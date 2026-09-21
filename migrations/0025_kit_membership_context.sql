PRAGMA foreign_keys = ON;

ALTER TABLE conversations ADD COLUMN product_id TEXT;
ALTER TABLE conversations ADD COLUMN product_version TEXT;
ALTER TABLE conversations ADD COLUMN product_section_id TEXT;

CREATE INDEX IF NOT EXISTS conversations_product_context
 ON conversations(user_id,product_id,created_at);
