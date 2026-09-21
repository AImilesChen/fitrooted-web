PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS saved_knowledge (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 item_type TEXT NOT NULL CHECK(item_type IN ('answer','card')),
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

CREATE INDEX IF NOT EXISTS saved_knowledge_owner ON saved_knowledge(user_id,updated_at DESC);
