CREATE TABLE IF NOT EXISTS user_term_records (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_key TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('favorite','observation','recent','plan_link')),
 term_id TEXT NOT NULL,
 subject TEXT NOT NULL DEFAULT '' CHECK(subject IN ('','guide','experience')),
 experience_id TEXT NOT NULL DEFAULT '',
 note TEXT NOT NULL DEFAULT '',
 observed_on TEXT,
 environment TEXT NOT NULL DEFAULT 'skip' CHECK(environment IN ('skip','cool','mild','warm','wet')),
 linked_type TEXT NOT NULL DEFAULT '' CHECK(linked_type IN ('','plan','routine')),
 linked_id TEXT NOT NULL DEFAULT '',
 revision INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(user_id,request_key)
);
CREATE INDEX IF NOT EXISTS user_term_records_owner ON user_term_records(user_id,updated_at);
CREATE UNIQUE INDEX IF NOT EXISTS user_term_favorite ON user_term_records(user_id,term_id,subject,experience_id) WHERE kind='favorite';
CREATE UNIQUE INDEX IF NOT EXISTS user_term_recent ON user_term_records(user_id) WHERE kind='recent';
CREATE UNIQUE INDEX IF NOT EXISTS user_term_plan_link ON user_term_records(user_id,term_id,experience_id,linked_type,linked_id) WHERE kind='plan_link';

CREATE TRIGGER IF NOT EXISTS remove_term_routine_links AFTER DELETE ON wellness_routines BEGIN
 DELETE FROM user_term_records WHERE user_id=OLD.user_id AND kind='plan_link' AND linked_type='routine' AND linked_id=OLD.id;
END;
CREATE TRIGGER IF NOT EXISTS remove_term_plan_links AFTER DELETE ON plans BEGIN
 DELETE FROM user_term_records WHERE user_id=OLD.user_id AND kind='plan_link' AND linked_type='plan' AND linked_id=OLD.id;
END;
