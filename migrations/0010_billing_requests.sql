PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS billing_requests(
 id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 subscription_id TEXT NOT NULL,customer_id TEXT NOT NULL,period_start INTEGER NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('refund','withdrawal')),
 status TEXT NOT NULL DEFAULT 'received',invoice_id TEXT,payment_intent_id TEXT,provider_ref TEXT,
 created_at TEXT NOT NULL,updated_at TEXT NOT NULL,
 UNIQUE(subscription_id,period_start,kind)
);
CREATE TABLE IF NOT EXISTS subscription_refund_periods(
 subscription_id TEXT NOT NULL,period_start INTEGER NOT NULL,created_at TEXT NOT NULL,
 PRIMARY KEY(subscription_id,period_start)
);
CREATE TABLE IF NOT EXISTS subscription_invoice_payments(
 invoice_id TEXT PRIMARY KEY,subscription_id TEXT NOT NULL,period_start INTEGER NOT NULL,payment_intent_id TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS billing_revocations(payment_intent_id TEXT PRIMARY KEY,created_at TEXT NOT NULL);
