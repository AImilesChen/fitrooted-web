ALTER TABLE subscriptions ADD COLUMN plan_code TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE payment_checkouts ADD COLUMN plan_code TEXT NOT NULL DEFAULT 'standard';
