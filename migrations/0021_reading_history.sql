CREATE TABLE IF NOT EXISTS user_reading_history (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_slug TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, article_slug)
);

CREATE INDEX IF NOT EXISTS user_reading_history_recent
  ON user_reading_history(user_id, updated_at DESC);
