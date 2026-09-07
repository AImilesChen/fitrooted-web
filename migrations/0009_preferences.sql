CREATE TABLE preference_versions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 version INTEGER NOT NULL, profile TEXT NOT NULL, source TEXT NOT NULL,
 source_conversation_id TEXT, confirmed_at TEXT NOT NULL, UNIQUE(user_id,version)
);
CREATE TABLE preference_suggestions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 changes TEXT NOT NULL, evidence TEXT NOT NULL, profile_version INTEGER NOT NULL,
 created_at TEXT NOT NULL
);
ALTER TABLE conversations ADD COLUMN profile_version INTEGER;
