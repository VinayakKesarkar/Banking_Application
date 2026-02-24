export interface SMSConfig {
    accountSid: string;
    authToken: string;
    from: string;
}

export async function sendSMS(
    recipientPhone: string,
    messageBody: string,
    config: SMSConfig
) {
    const { accountSid, authToken, from } = config;
    const isMock = !accountSid || !authToken || !from;

    if (isMock) {
        console.warn("[LOCAL SMS MOCK] Twilio credentials missing in .dev.vars.");
        console.log("--- [LOCAL SMS MOCK] ---");
        console.log(`To: ${recipientPhone}`);
        console.log(`From: ${from || "SYSTEM"}`);
        console.log(`Message: ${messageBody}`);
        console.log("------------------------");
        return true; // Return true to simulate success in logs
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    // Format phone number for global delivery
    let formattedPhone = recipientPhone.replace(/\D/g, ''); // Remove non-digits
    if (formattedPhone.length === 10) {
        formattedPhone = '+91' + formattedPhone; // Assume India for 10 digits
    } else if (!formattedPhone.startsWith('+')) {
        formattedPhone = '+' + formattedPhone;
    }

    console.log(`Twilio SMS: Sending to ${formattedPhone} from ${from}`);

    const params = new URLSearchParams();
    params.append('To', formattedPhone);
    params.append('From', from);
    params.append('Body', messageBody);

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': 'Basic ' + btoa(`${accountSid}:${authToken}`),
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        });

        const data = await response.json() as any;
        if (!response.ok) {
            console.error('Twilio SMS API Error Response:', JSON.stringify(data));
            return false;
        }

        console.log(`Twilio SMS successful: ${data.sid}`);
        return true;
    } catch (error) {
        console.error('Twilio SMS fetch error:', error);
        return false;
    }
}

export async function sendEmail(
    recipientEmail: string,
    subject: string,
    content: string,
    emailService: any
) {
    const isMock = !emailService || emailService === "MOCK";

    if (isMock) {
        console.log("--- [LOCAL EMAIL MOCK] ---");
        console.log(`To: ${recipientEmail}`);
        console.log(`Subject: ${subject}`);
        console.log(`Content: ${content}`);
        console.log("--------------------------");
        return true;
    }

    console.log(`Cloudflare Email: Sending to ${recipientEmail}`);

    try {
        await emailService.send({
            to: recipientEmail,
            subject: subject,
            text: content
        });
        console.log("Cloudflare Email successful");
        return true;
    } catch (error: any) {
        if (error.message?.includes("couldn't find a local dev session")) {
            console.warn('Cloudflare Email: Local Dev Warning - "emails-service" not running. Falling back to console log...');
            console.log("--- [LOCAL EMAIL MOCK (FALLBACK)] ---");
            console.log(`To: ${recipientEmail}`);
            console.log(`Subject: ${subject}`);
            console.log(`Content: ${content}`);
            console.log("-------------------------------------");
            return true;
        } else {
            console.error('Cloudflare Email error:', error);
            return false;
        }
    }
}

export async function sendPush(
    topic: string,
    title: string,
    message: string
) {
    console.log(`[Push] Sending to ntfy.sh topic: ${topic}`);

    try {
        const response = await fetch(`https://ntfy.sh/${topic}`, {
            method: 'POST',
            headers: {
                'Title': title,
                'Priority': 'high'
            },
            body: message
        });

        if (response.ok) {
            console.log(`[Push] Push notification successful`);
            return true;
        } else {
            console.error(`[Push] ntfy.sh error: ${response.statusText}`);
            return false;
        }
    } catch (error) {
        console.error(`[Push] Fetch error:`, error);
        return false;
    }
}
