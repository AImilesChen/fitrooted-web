PRAGMA foreign_keys = ON;

ALTER TABLE saved_knowledge RENAME TO saved_knowledge_v22;
DROP INDEX IF EXISTS saved_knowledge_owner;

CREATE TABLE saved_knowledge (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 item_type TEXT NOT NULL CHECK(item_type IN ('answer','card','path')),
 item_id TEXT NOT NULL,
 collection_key TEXT NOT NULL CHECK(collection_key IN ('general','fat-loss','strength','nutrition','habits')),
 note TEXT NOT NULL DEFAULT '',
 save_status TEXT NOT NULL CHECK(save_status IN ('later','reference','next')),
 snapshot TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(user_id,item_type,item_id)
);

INSERT INTO saved_knowledge(id,user_id,item_type,item_id,collection_key,note,save_status,snapshot,version,created_at,updated_at)
SELECT id,user_id,item_type,item_id,collection_key,note,save_status,snapshot,version,created_at,updated_at FROM saved_knowledge_v22;

DROP TABLE saved_knowledge_v22;
CREATE INDEX saved_knowledge_owner ON saved_knowledge(user_id,updated_at DESC);
