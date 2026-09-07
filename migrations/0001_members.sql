PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL,
 created_at TEXT NOT NULL, adult_confirmed_at TEXT, consent_version TEXT,
 ai_consent_at TEXT, profile TEXT NOT NULL DEFAULT '{}', version INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TEXT NOT NULL, csrf TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS oauth_states (
 state_hash TEXT PRIMARY KEY, verifier TEXT NOT NULL, nonce TEXT NOT NULL, expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS plans (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 template_id TEXT NOT NULL, days TEXT NOT NULL, minutes INTEGER NOT NULL,
 version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS plans_owner ON plans(user_id,created_at);
CREATE TABLE IF NOT EXISTS activity_logs (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 date TEXT NOT NULL, activity TEXT NOT NULL, minutes INTEGER NOT NULL,
 created_at TEXT NOT NULL, UNIQUE(user_id,date,activity)
);
CREATE INDEX IF NOT EXISTS logs_owner ON activity_logs(user_id,date);
CREATE TABLE IF NOT EXISTS ai_requests (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK(status IN ('pending','complete','failed')), kind TEXT NOT NULL,
 created_at TEXT NOT NULL, expires_at TEXT NOT NULL, response TEXT, code TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_ai ON ai_requests(user_id) WHERE status='pending';
CREATE INDEX IF NOT EXISTS ai_owner ON ai_requests(user_id,created_at);
CREATE TABLE IF NOT EXISTS conversations (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_id TEXT NOT NULL UNIQUE REFERENCES ai_requests(id) ON DELETE CASCADE,
 question TEXT NOT NULL, answer TEXT NOT NULL, sources TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS conversations_owner ON conversations(user_id,created_at);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at TEXT NOT NULL);
