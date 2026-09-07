ALTER TABLE ai_requests ADD COLUMN billing_period TEXT;
CREATE INDEX IF NOT EXISTS ai_usage_period ON ai_requests(user_id,billing_period,status);
