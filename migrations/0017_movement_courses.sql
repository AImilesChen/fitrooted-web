CREATE TABLE IF NOT EXISTS course_progress (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 course_id TEXT NOT NULL, lesson_id TEXT NOT NULL, bookmarked INTEGER NOT NULL DEFAULT 0,
 reviewed TEXT NOT NULL DEFAULT '[]', revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL,
 PRIMARY KEY(user_id,course_id)
);
CREATE TABLE IF NOT EXISTS course_sessions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 course_id TEXT NOT NULL, lesson_id TEXT NOT NULL, date TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('learning','practice')),
 minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 180),
 status TEXT NOT NULL CHECK(status IN ('planned','completed','canceled')),
 revision INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS course_sessions_user_date ON course_sessions(user_id,date);
