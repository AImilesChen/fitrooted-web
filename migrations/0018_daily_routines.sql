CREATE TABLE IF NOT EXISTS wellness_routines (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_key TEXT NOT NULL,
 action_id TEXT NOT NULL,
 template_version TEXT NOT NULL,
 snapshot TEXT NOT NULL,
 name TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('full','simple')),
 trigger_type TEXT NOT NULL CHECK(trigger_type IN ('after_event','time','now')),
 trigger_value TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused')),
 revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(user_id,request_key)
);
CREATE INDEX IF NOT EXISTS wellness_routines_owner ON wellness_routines(user_id,updated_at);

CREATE TABLE IF NOT EXISTS wellness_routine_runs (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 routine_id TEXT REFERENCES wellness_routines(id) ON DELETE SET NULL,
 action_id TEXT NOT NULL,
 template_version TEXT NOT NULL,
 snapshot TEXT NOT NULL,
 statuses TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('in_progress','paused','completed','stopped')),
 feedback TEXT NOT NULL DEFAULT '' CHECK(feedback IN ('','helpful','neutral','change')),
 revision INTEGER NOT NULL DEFAULT 1,
 started_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 completed_at TEXT
);
CREATE INDEX IF NOT EXISTS wellness_routine_runs_owner ON wellness_routine_runs(user_id,updated_at);
CREATE INDEX IF NOT EXISTS wellness_routine_runs_routine ON wellness_routine_runs(user_id,routine_id,updated_at);
