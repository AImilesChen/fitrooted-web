PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS saved_actions (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 question TEXT NOT NULL,
 answer TEXT NOT NULL,
 sources TEXT NOT NULL,
 created_at TEXT NOT NULL,
 UNIQUE(user_id, conversation_id)
);
CREATE INDEX IF NOT EXISTS saved_actions_owner ON saved_actions(user_id, created_at);
