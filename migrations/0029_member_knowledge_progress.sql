PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS user_knowledge_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_slug TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('in_progress','completed','revisit')),
  version INTEGER NOT NULL DEFAULT 1,
  completed_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, article_slug)
);

CREATE INDEX IF NOT EXISTS user_knowledge_progress_recent
  ON user_knowledge_progress(user_id, updated_at DESC);
