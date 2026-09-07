PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS account_deletion_requests(
 id TEXT PRIMARY KEY,
 user_id TEXT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','retry','completed')),
 phase TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 last_code TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS prevent_ai_when_deleting BEFORE INSERT ON ai_requests
WHEN EXISTS(SELECT 1 FROM account_deletion_requests WHERE user_id=NEW.user_id AND status IN ('pending','retry'))
BEGIN SELECT RAISE(ABORT,'ACCOUNT_DELETION_PENDING'); END;
CREATE TRIGGER IF NOT EXISTS prevent_pdf_when_deleting BEFORE INSERT ON pdf_orders
WHEN EXISTS(SELECT 1 FROM account_deletion_requests WHERE user_id=NEW.user_id AND status IN ('pending','retry'))
BEGIN SELECT RAISE(ABORT,'ACCOUNT_DELETION_PENDING'); END;
CREATE TRIGGER IF NOT EXISTS prevent_checkout_when_deleting BEFORE INSERT ON payment_checkouts
WHEN EXISTS(SELECT 1 FROM account_deletion_requests WHERE user_id=NEW.user_id AND status IN ('pending','retry'))
BEGIN SELECT RAISE(ABORT,'ACCOUNT_DELETION_PENDING'); END;
ALTER TABLE pdf_refund_requests ADD COLUMN updated_at TEXT;
ALTER TABLE pdf_refund_requests ADD COLUMN provider_ref TEXT;
