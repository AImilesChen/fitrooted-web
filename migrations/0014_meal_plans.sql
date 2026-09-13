CREATE TABLE IF NOT EXISTS meal_plans (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 week TEXT NOT NULL,
 servings INTEGER NOT NULL CHECK(servings BETWEEN 1 AND 4),
 menu TEXT NOT NULL,
 snapshot TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 updated_at TEXT NOT NULL,
 UNIQUE(user_id,week)
);
CREATE INDEX IF NOT EXISTS meal_plans_owner ON meal_plans(user_id,week);
