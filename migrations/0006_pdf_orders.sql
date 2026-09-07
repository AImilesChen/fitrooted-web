PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS pdf_orders (
 id TEXT PRIMARY KEY,
 user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 sku TEXT NOT NULL,
 product_version TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','paid','refunded','expired')),
 checkout_id TEXT UNIQUE,
 payment_intent_id TEXT UNIQUE,
 customer_id TEXT NOT NULL,
 amount_cents INTEGER NOT NULL,
 currency TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 delivery_requested_at TEXT,
 terms_version TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS pdf_order_owner ON pdf_orders(user_id,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS pdf_one_pending ON pdf_orders(user_id,sku) WHERE status='pending';
CREATE TABLE IF NOT EXISTS pdf_events(id TEXT PRIMARY KEY,type TEXT NOT NULL,processed_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pdf_revocations(payment_intent_id TEXT PRIMARY KEY,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pdf_refund_requests(
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES pdf_orders(id),
 kind TEXT NOT NULL CHECK(kind IN ('refund','withdrawal')),
 status TEXT NOT NULL DEFAULT 'received',created_at TEXT NOT NULL,
 UNIQUE(order_id,kind)
);
