PRAGMA foreign_keys = ON;

ALTER TABLE users ADD COLUMN knowledge_plan_revision INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS knowledge_plan_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_slug TEXT NOT NULL,
  action_text TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft','confirmed')),
  snapshot TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, article_slug)
);

CREATE INDEX IF NOT EXISTS knowledge_plan_item_owner ON knowledge_plan_items(user_id, updated_at DESC);

CREATE TRIGGER knowledge_plan_item_insert AFTER INSERT ON knowledge_plan_items BEGIN
 UPDATE users SET knowledge_plan_revision=knowledge_plan_revision+1 WHERE id=NEW.user_id;
 UPDATE activity_reviews SET stale=1 WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER knowledge_plan_item_update AFTER UPDATE ON knowledge_plan_items BEGIN
 UPDATE users SET knowledge_plan_revision=knowledge_plan_revision+1 WHERE id=NEW.user_id;
 UPDATE activity_reviews SET stale=1 WHERE user_id=NEW.user_id;
END;
CREATE TRIGGER knowledge_plan_item_delete AFTER DELETE ON knowledge_plan_items BEGIN
 UPDATE users SET knowledge_plan_revision=knowledge_plan_revision+1 WHERE id=OLD.user_id;
 UPDATE activity_reviews SET stale=1 WHERE user_id=OLD.user_id;
END;
