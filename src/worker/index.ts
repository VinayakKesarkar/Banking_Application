import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { sendSMS, sendEmail, sendPush } from './services/notifications';
import bcrypt from "bcryptjs";

const app = new Hono<{ Bindings: Env }>();

const JWT_SECRET = "kodbank-secret-key-2024";
const TOKEN_EXPIRY_DAYS = 7;
const COOKIE_NAME = "kodbank_token";

interface Env {
  DB: D1Database;
  TWILIO_ACCOUNT_SID: string;
  TWILIO_AUTH_TOKEN: string;
  TWILIO_FROM_NUMBER: string;
  EMAILS: any; // Cloudflare Email Service binding
}

const CURRENCIES = [
  { label: 'USD ($)', value: 'USD', symbol: '$' },
  { label: 'EUR (€)', value: 'EUR', symbol: '€' },
  { label: 'GBP (£)', value: 'GBP', symbol: '£' },
  { label: 'INR (₹)', value: 'INR', symbol: '₹' },
  { label: 'JPY (¥)', value: 'JPY', symbol: '¥' },
];

// Helper: Generate UUID
function generateUUID(): string {
  return crypto.randomUUID();
}

// Helper: Create JWT token
async function createJWT(payload: object, secret: string): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const exp = now + TOKEN_EXPIRY_DAYS * 24 * 60 * 60;

  const fullPayload = { ...payload, iat: now, exp };

  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const encodedPayload = btoa(JSON.stringify(fullPayload)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${encodedHeader}.${encodedPayload} `)
  );

  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

  return `${encodedHeader}.${encodedPayload}.${encodedSignature} `;
}

// Helper: Verify JWT token
async function verifyJWT(token: string, secret: string): Promise<{ uid: string; exp: number } | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, encodedSignature] = parts;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signatureData = Uint8Array.from(
      atob(encodedSignature.replace(/-/g, "+").replace(/_/g, "/")),
      c => c.charCodeAt(0)
    );

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureData,
      encoder.encode(`${encodedHeader}.${encodedPayload} `)
    );

    if (!isValid) return null;

    const payload = JSON.parse(atob(encodedPayload.replace(/-/g, "+").replace(/_/g, "/")));

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// Register endpoint
app.post("/api/register", async (c) => {
  try {
    const body = await c.req.json();
    const { username, email, password, phone } = body;

    if (!username || !email || !password || !phone) {
      return c.json({ message: "All fields are required" }, 400);
    }

    if (password.length < 6) {
      return c.json({ message: "Password must be at least 6 characters" }, 400);
    }

    // Check if user already exists
    const existingUser = await c.env.DB.prepare(
      "SELECT id FROM users WHERE email = ?"
    ).bind(email).first();

    if (existingUser) {
      return c.json({ message: "Email already registered" }, 400);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const uid = generateUUID();

    // Create user
    await c.env.DB.prepare(
      "INSERT INTO users (uid, username, email, password, phone, balance, role) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(uid, username, email, hashedPassword, phone, 100000, "Customer").run();

    // Create JWT token
    const token = await createJWT({ uid }, JWT_SECRET);
    const expiry = new Date(Date.now() + TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString();

    // Save token to database
    await c.env.DB.prepare(
      "INSERT INTO tokens (token, uid, expiry) VALUES (?, ?, ?)"
    ).bind(token, uid, expiry).run();

    // Set cookie
    setCookie(c, COOKIE_NAME, token, {
      httpOnly: true,
      path: "/",
      sameSite: "None",
      secure: true,
      maxAge: TOKEN_EXPIRY_DAYS * 24 * 60 * 60,
    });

    return c.json({ message: "Registration successful" }, 201);
  } catch (error) {
    console.error("Registration error:", error);
    return c.json({ message: `Registration failed: ${error instanceof Error ? error.message : 'Unknown error'} ` }, 500);
  }
});

// Login endpoint
app.post("/api/login", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;

    if (!email || !password) {
      return c.json({ message: "Email and password are required" }, 400);
    }

    // Find user
    const user = await c.env.DB.prepare(
      "SELECT uid, password, login_attempts, lock_until FROM users WHERE email = ?"
    ).bind(email).first<{ uid: string; password: string; login_attempts: number; lock_until: string | null }>();

    if (!user) {
      return c.json({ message: "Invalid email or password" }, 401);
    }

    // Check if account is locked
    if (user.lock_until && new Date(user.lock_until) > new Date()) {
      const lockUntilDate = new Date(user.lock_until);
      return c.json({
        message: `Account is locked until ${lockUntilDate.toLocaleString()}. Too many failed attempts.`
      }, 403);
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      const newAttempts = (user.login_attempts || 0) + 1;
      let lockUntil = user.lock_until;

      if (newAttempts >= 5) {
        // Lock for 15 minutes
        lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      }

      await c.env.DB.prepare(
        "UPDATE users SET login_attempts = ?, lock_until = ? WHERE email = ?"
      ).bind(newAttempts, lockUntil, email).run();

      return c.json({ message: "Invalid email or password" }, 401);
    }

    // Reset attempts on success
    await c.env.DB.prepare(
      "UPDATE users SET login_attempts = 0, lock_until = NULL WHERE email = ?"
    ).bind(email).run();

    // Delete any existing tokens for this user
    await c.env.DB.prepare("DELETE FROM tokens WHERE uid = ?").bind(user.uid).run();

    // Create new JWT token
    const token = await createJWT({ uid: user.uid }, JWT_SECRET);
    const expiry = new Date(Date.now() + TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString();

    // Save token to database
    await c.env.DB.prepare(
      "INSERT INTO tokens (token, uid, expiry) VALUES (?, ?, ?)"
    ).bind(token, user.uid, expiry).run();

    // Set cookie
    setCookie(c, COOKIE_NAME, token, {
      httpOnly: true,
      path: "/",
      sameSite: "None",
      secure: true,
      maxAge: TOKEN_EXPIRY_DAYS * 24 * 60 * 60,
    });

    return c.json({ message: "Login successful" }, 200);
  } catch (error) {
    console.error("Login error:", error);
    return c.json({ message: "Login failed" }, 500);
  }
});

// Logout endpoint
app.post("/api/logout", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);

    if (token) {
      // Delete token from database
      await c.env.DB.prepare("DELETE FROM tokens WHERE token = ?").bind(token).run();
    }

    // Clear cookie
    setCookie(c, COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      sameSite: "None",
      secure: true,
      maxAge: 0,
    });

    return c.json({ message: "Logout successful" }, 200);
  } catch (error) {
    console.error("Logout error:", error);
    return c.json({ message: "Logout failed" }, 500);
  }
});

// Get current user
app.get("/api/me", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);

    if (!token) {
      return c.json({ message: "Not authenticated" }, 401);
    }

    // Verify JWT
    const payload = await verifyJWT(token, JWT_SECRET);
    if (!payload) {
      return c.json({ message: "Invalid or expired token" }, 401);
    }

    // Check token in database
    const dbToken = await c.env.DB.prepare(
      "SELECT expiry FROM tokens WHERE token = ? AND uid = ?"
    ).bind(token, payload.uid).first<{ expiry: string }>();

    if (!dbToken) {
      return c.json({ message: "Token not found" }, 401);
    }

    // Check expiry
    if (new Date(dbToken.expiry) < new Date()) {
      await c.env.DB.prepare("DELETE FROM tokens WHERE token = ?").bind(token).run();
      return c.json({ message: "Token expired" }, 401);
    }

    // Get user
    const user = await c.env.DB.prepare(
      "SELECT uid, username, email, phone, role, balance FROM users WHERE uid = ?"
    ).bind(payload.uid).first();

    if (!user) {
      return c.json({ message: "User not found" }, 404);
    }

    return c.json({ user }, 200);
  } catch (error) {
    console.error("Get user error:", error);
    return c.json({ message: "Failed to get user" }, 500);
  }
});

// Get balance
app.get("/api/balance", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);

    if (!token) {
      return c.json({ message: "Not authenticated" }, 401);
    }

    // Verify JWT
    const payload = await verifyJWT(token, JWT_SECRET);
    if (!payload) {
      return c.json({ message: "Invalid or expired token" }, 401);
    }

    // Check token in database
    const dbToken = await c.env.DB.prepare(
      "SELECT expiry FROM tokens WHERE token = ? AND uid = ?"
    ).bind(token, payload.uid).first<{ expiry: string }>();

    if (!dbToken) {
      return c.json({ message: "Token not found in database" }, 401);
    }

    // Check expiry
    if (new Date(dbToken.expiry) < new Date()) {
      await c.env.DB.prepare("DELETE FROM tokens WHERE token = ?").bind(token).run();
      return c.json({ message: "Token expired" }, 401);
    }

    // Get balance
    const user = await c.env.DB.prepare(
      "SELECT balance FROM users WHERE uid = ?"
    ).bind(payload.uid).first<{ balance: number }>();

    if (!user) {
      return c.json({ message: "User not found" }, 404);
    }

    return c.json({ balance: user.balance }, 200);
  } catch (error) {
    console.error("Get balance error:", error);
    return c.json({ message: "Failed to get balance" }, 500);
  }
});

// Get token info
app.get("/api/token", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);

    if (!token) {
      return c.json({ message: "Not authenticated" }, 401);
    }

    // Verify JWT
    const payload = await verifyJWT(token, JWT_SECRET);
    if (!payload) {
      return c.json({ message: "Invalid or expired token" }, 401);
    }

    // Check token in database
    const dbToken = await c.env.DB.prepare(
      "SELECT expiry FROM tokens WHERE token = ? AND uid = ?"
    ).bind(token, payload.uid).first<{ expiry: string }>();

    if (!dbToken) {
      return c.json({ message: "Token not found" }, 401);
    }

    return c.json({
      token,
      uid: payload.uid,
      expiry: dbToken.expiry,
    }, 200);
  } catch (error) {
    console.error("Get token error:", error);
    return c.json({ message: "Failed to get token" }, 500);
  }
});

// Transfer endpoint
app.post("/api/transfer", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);
    if (!token) return c.json({ message: "Not authenticated" }, 401);

    const payload = await verifyJWT(token, JWT_SECRET);
    if (!payload) return c.json({ message: "Invalid or expired token" }, 401);

    const body = await c.req.json();
    const { recipientEmail, amount, currency = "USD" } = body;

    if (!recipientEmail || !amount || amount <= 0) {
      return c.json({ message: "Invalid recipient or amount" }, 400);
    }

    // Get sender info
    const sender = await c.env.DB.prepare(
      "SELECT uid, balance FROM users WHERE uid = ?"
    ).bind(payload.uid).first<{ uid: string; balance: number }>();

    if (!sender) return c.json({ message: "Sender not found" }, 404);
    if (sender.balance < amount) return c.json({ message: "Insufficient balance" }, 400);

    // Get recipient info
    const recipient = await c.env.DB.prepare(
      "SELECT uid FROM users WHERE email = ?"
    ).bind(recipientEmail).first<{ uid: string }>();

    if (!recipient) return c.json({ message: "Recipient not found" }, 404);
    if (recipient.uid === sender.uid) return c.json({ message: "Cannot transfer to yourself" }, 400);

    const txid = crypto.randomUUID();

    // Perform transaction using batch for atomicity
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE users SET balance = balance - ? WHERE uid = ?").bind(amount, sender.uid),
      c.env.DB.prepare("UPDATE users SET balance = balance + ? WHERE uid = ?").bind(amount, recipient.uid),
      c.env.DB.prepare("INSERT INTO transactions (txid, from_uid, to_uid, amount, currency, type, status) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(txid, sender.uid, recipient.uid, amount, currency, "Transfer", "Success")
    ]);

    // Async Notifications (don't block response)
    const triggerNotifications = async () => {
      console.log(`[DEBUG] triggerNotifications started for txid: ${txid} `);

      // Warn immediately if credentials are missing
      if (!c.env.TWILIO_ACCOUNT_SID || !c.env.TWILIO_AUTH_TOKEN || !c.env.TWILIO_FROM_NUMBER) {
        console.warn("[DEBUG] WARNING: Twilio credentials or FROM number are missing in your environment (.dev.vars). SMS will fail.");
      }

      try {
        const senderInfo = await c.env.DB.prepare("SELECT username FROM users WHERE uid = ?").bind(sender.uid).first<{ username: string }>();
        const recipientInfo = await c.env.DB.prepare("SELECT username, email, phone, balance FROM users WHERE uid = ?").bind(recipient.uid).first<{ username: string, email: string, phone: string, balance: number }>();

        console.log(`[DEBUG] Sender found: ${!!senderInfo}, Recipient found: ${!!recipientInfo}`);

        if (senderInfo && recipientInfo) {
          console.log(`[DEBUG] Recipient Email: ${recipientInfo.email}, Phone: ${recipientInfo.phone}`);
          const dateStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
          const symbol = CURRENCIES.find(curr => curr.value === currency)?.symbol || currency;
          const commonMessage = `KodBank: You have received ${symbol}${amount} from ${senderInfo.username}. TXID: ${txid}. Date: ${dateStr}. Bal: ${symbol}${recipientInfo.balance.toFixed(2)}`;

          console.log(`[DEBUG] Triggering notifications for recipient: ${recipientInfo.username}`);

          // Send SMS
          let smsSent = false;
          if (recipientInfo.phone) {
            console.log(`[DEBUG] Attempting SMS to ${recipientInfo.phone}...`);
            smsSent = await sendSMS(recipientInfo.phone, commonMessage, {
              accountSid: c.env.TWILIO_ACCOUNT_SID,
              authToken: c.env.TWILIO_AUTH_TOKEN,
              from: c.env.TWILIO_FROM_NUMBER
            });
            console.log(`[DEBUG] SMS result: ${smsSent ? 'SUCCESS' : 'FAILURE'}`);
          } else {
            console.warn(`[DEBUG] Skipping SMS: Recipient phone is missing.`);
          }

          // Send Email
          console.log(`[DEBUG] Attempting Email to ${recipientInfo.email}...`);
          const emailSent = await sendEmail(
            recipientInfo.email,
            `Transaction Alert: ${symbol}${amount} Received`,
            commonMessage,
            c.env.EMAILS
          );
          console.log(`[DEBUG] Email result: ${emailSent ? 'SUCCESS' : 'FAILURE'}`);

          // Send Push (ntfy.sh) - Simple real-time alternative
          const pushTopic = `kodbank_${recipientInfo.username.toLowerCase().replace(/\s+/g, '_')}`;
          console.log(`[DEBUG] Attempting Push to ntfy.sh topic: ${pushTopic}...`);
          await sendPush(
            pushTopic,
            `KodBank: ${symbol}${amount} Received`,
            commonMessage
          );

          if (smsSent || emailSent) {
            console.log(`[DEBUG] Updating notifications_sent for ${txid}`);
            await c.env.DB.prepare("UPDATE transactions SET notifications_sent = 1 WHERE txid = ?").bind(txid).run();
          }
        } else {
          console.warn(`[DEBUG] Notifications skipped: Missing database info for sender or recipient.`);
        }
      } catch (e) {
        console.error("[DEBUG] Notification trigger error:", e);
      }
    };

    // Cloudflare Workers use waitUntil to keep the worker alive for background tasks
    c.executionCtx.waitUntil(triggerNotifications());

    return c.json({ message: "Transfer successful", txid }, 200);
  } catch (error) {
    console.error("Transfer error:", error);
    return c.json({ message: "Transfer failed" }, 500);
  }
});

// Get transactions endpoint
app.get("/api/transactions", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);
    if (!token) return c.json({ message: "Not authenticated" }, 401);

    const payload = await verifyJWT(token, JWT_SECRET);
    if (!payload) return c.json({ message: "Invalid or expired token" }, 401);

    const transactions = await c.env.DB.prepare(`
      SELECT t.*, u_from.email as from_email, u_to.email as to_email
      FROM transactions t
      LEFT JOIN users u_from ON t.from_uid = u_from.uid
      LEFT JOIN users u_to ON t.to_uid = u_to.uid
      WHERE t.from_uid = ? OR t.to_uid = ?
  ORDER BY t.created_at DESC
    `).bind(payload.uid, payload.uid).all();

    return c.json({ transactions: transactions.results }, 200);
  } catch (error) {
    console.error("Get transactions error:", error);
    return c.json({ message: "Failed to fetch transactions" }, 500);
  }
});

// Get all users for autocomplete (excluding self)
app.get("/api/users", async (c) => {
  try {
    const token = getCookie(c, COOKIE_NAME);
    if (!token) return c.json({ message: "Not authenticated" }, 401);

    const payload = await verifyJWT(token, JWT_SECRET);
    if (!payload) return c.json({ message: "Invalid or expired token" }, 401);

    const users = await c.env.DB.prepare(
      "SELECT username, email FROM users WHERE uid != ?"
    ).bind(payload.uid).all();

    return c.json({ users: users.results }, 200);
  } catch (error) {
    console.error("Get users error:", error);
    return c.json({ message: "Failed to fetch users" }, 500);
  }
});

export default app;
