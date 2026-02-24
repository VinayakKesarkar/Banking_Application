-- Migration 5: Rename whatsapp_sent to notifications_sent
-- SQLite doesn't support directly renaming columns in all scenarios, 
-- but since we just added it and it's local D1, we can try RENAME COLUMN if supported,
-- or just add the new one and drop the old one (or just keep it simple).
-- For D1/SQLite, RENAME COLUMN IS supported for newer versions.

ALTER TABLE transactions RENAME COLUMN whatsapp_sent TO notifications_sent;
