PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS payment_customers (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 customer_id TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS subscriptions (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 customer_id TEXT NOT NULL,
 price_id TEXT NOT NULL,
 status TEXT NOT NULL,
 paid INTEGER NOT NULL DEFAULT 0 CHECK(paid IN (0,1)),
 current_period_start INTEGER NOT NULL,
 current_period_end INTEGER NOT NULL,
 cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
 sync_version INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS subscription_owner ON subscriptions(user_id,current_period_end);
CREATE TABLE IF NOT EXISTS payment_sync (
 subscription_id TEXT PRIMARY KEY,
 version INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS payment_events (
 id TEXT PRIMARY KEY,
 type TEXT NOT NULL,
 processed_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_checkouts (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 request_key TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
