CREATE TABLE IF NOT EXISTS user_term_completions (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_key TEXT NOT NULL,
 kind TEXT NOT NULL DEFAULT 'completed' CHECK(kind='completed'),
 term_id TEXT NOT NULL,
 experience_id TEXT NOT NULL,
 completed_on TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(user_id,request_key),
 UNIQUE(user_id,term_id,experience_id)
);
CREATE INDEX IF NOT EXISTS user_term_completions_owner ON user_term_completions(user_id,updated_at);
