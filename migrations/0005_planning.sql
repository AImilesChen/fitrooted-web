ALTER TABLE users ADD COLUMN plan_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE plans ADD COLUMN previous_id TEXT;
ALTER TABLE plans ADD COLUMN snapshot TEXT NOT NULL DEFAULT '{}';
ALTER TABLE activity_logs ADD COLUMN plan_version_id TEXT;
ALTER TABLE activity_logs ADD COLUMN timezone TEXT NOT NULL DEFAULT 'UTC';
ALTER TABLE activity_logs ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
CREATE TABLE activity_reviews (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 from_date TEXT NOT NULL, to_date TEXT NOT NULL, timezone TEXT NOT NULL,
 result TEXT NOT NULL, stale INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE INDEX reviews_owner ON activity_reviews(user_id,created_at);
CREATE TRIGGER logs_updated_reviews AFTER UPDATE ON activity_logs BEGIN
 UPDATE activity_reviews SET stale=1 WHERE user_id=NEW.user_id AND (OLD.date BETWEEN date(from_date,'-31 days') AND to_date OR NEW.date BETWEEN date(from_date,'-31 days') AND to_date);
END;
CREATE TRIGGER logs_deleted_reviews AFTER DELETE ON activity_logs BEGIN
 UPDATE activity_reviews SET stale=1 WHERE user_id=OLD.user_id AND OLD.date BETWEEN date(from_date,'-31 days') AND to_date;
END;
CREATE TRIGGER logs_added_reviews AFTER INSERT ON activity_logs BEGIN
 UPDATE activity_reviews SET stale=1 WHERE user_id=NEW.user_id AND NEW.date BETWEEN date(from_date,'-31 days') AND to_date;
END;
ALTER TABLE users ADD COLUMN activity_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ai_requests ADD COLUMN input_hash TEXT;
ALTER TABLE activity_reviews ADD COLUMN request_id TEXT;
CREATE TRIGGER activity_revision_insert AFTER INSERT ON activity_logs BEGIN UPDATE users SET activity_revision=activity_revision+1 WHERE id=NEW.user_id; END;
CREATE TRIGGER activity_revision_update AFTER UPDATE ON activity_logs BEGIN UPDATE users SET activity_revision=activity_revision+1 WHERE id=NEW.user_id; END;
CREATE TRIGGER activity_revision_delete AFTER DELETE ON activity_logs BEGIN UPDATE users SET activity_revision=activity_revision+1 WHERE id=OLD.user_id; END;
CREATE TRIGGER reviews_stale_cache AFTER UPDATE OF stale ON activity_reviews WHEN NEW.stale=1 BEGIN UPDATE ai_requests SET response=NULL WHERE id=NEW.request_id AND user_id=NEW.user_id; END;
CREATE TRIGGER reviews_deleted_cache AFTER DELETE ON activity_reviews BEGIN UPDATE ai_requests SET response=NULL WHERE id=OLD.request_id AND user_id=OLD.user_id; END;
