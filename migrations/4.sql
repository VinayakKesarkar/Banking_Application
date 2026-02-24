-- Migration 4: Add security and notification fields
ALTER TABLE users ADD COLUMN login_attempts INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN lock_until TIMESTAMP NULL;
ALTER TABLE transactions ADD COLUMN whatsapp_sent INTEGER DEFAULT 0; -- 0 for false, 1 for true
