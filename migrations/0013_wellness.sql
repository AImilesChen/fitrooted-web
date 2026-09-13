CREATE TABLE wellness_actions (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 action_id TEXT NOT NULL,
 template_version TEXT NOT NULL,
 snapshot TEXT NOT NULL,
 date TEXT NOT NULL,
 slot TEXT NOT NULL CHECK(slot IN ('morning','midday','evening')),
 frequency TEXT NOT NULL CHECK(frequency IN ('once','weekly')),
 minutes INTEGER NOT NULL CHECK(minutes IN (5,10,20)),
 status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','done','skipped')),
 reason TEXT NOT NULL DEFAULT '' CHECK(reason IN ('','time','complex','stop')),
 revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 UNIQUE(user_id,action_id,date,slot)
);
CREATE INDEX wellness_owner_date ON wellness_actions(user_id,date);
