CREATE TABLE IF NOT EXISTS editorial_heads (
 slug TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0,
 published_version_id TEXT, withdrawn INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS editorial_versions (
 id TEXT PRIMARY KEY, slug TEXT NOT NULL REFERENCES editorial_heads(slug),
 revision INTEGER NOT NULL, article_json TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('draft','reviewed','published')),
 created_by TEXT NOT NULL, created_at TEXT NOT NULL,
 reviewed_by TEXT, reviewed_at TEXT, review_note TEXT,
 published_by TEXT, published_at TEXT, UNIQUE(slug,revision)
);
CREATE INDEX IF NOT EXISTS editorial_versions_slug ON editorial_versions(slug,revision);
CREATE TABLE IF NOT EXISTS editorial_source_controls (
 source_id TEXT PRIMARY KEY, withdrawn INTEGER NOT NULL DEFAULT 0,
 reason TEXT NOT NULL, updated_by TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS editorial_audit (
 id TEXT PRIMARY KEY, action TEXT NOT NULL, target TEXT NOT NULL,
 actor TEXT NOT NULL, note TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS editorial_feedback (
 id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 article_slug TEXT NOT NULL, category TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved','dismissed')),
 resolution TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS editorial_feedback_status ON editorial_feedback(status,created_at);
CREATE TABLE IF NOT EXISTS editorial_source_heads (
 source_id TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0,
 published_version_id TEXT, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS editorial_source_versions (
 id TEXT PRIMARY KEY, source_id TEXT NOT NULL REFERENCES editorial_source_heads(source_id),
 revision INTEGER NOT NULL, source_json TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('draft','reviewed','published')),
 created_by TEXT NOT NULL, created_at TEXT NOT NULL,
 reviewed_by TEXT, reviewed_at TEXT, review_note TEXT,
 published_by TEXT, published_at TEXT, UNIQUE(source_id,revision)
);
CREATE TABLE IF NOT EXISTS editorial_meta (
 singleton INTEGER PRIMARY KEY CHECK(singleton=1), revision INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO editorial_meta(singleton,revision) VALUES(1,0);
CREATE TRIGGER IF NOT EXISTS editorial_heads_insert AFTER INSERT ON editorial_heads BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_heads_update AFTER UPDATE ON editorial_heads BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_versions_insert AFTER INSERT ON editorial_versions BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_versions_update AFTER UPDATE ON editorial_versions BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_source_heads_insert AFTER INSERT ON editorial_source_heads BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_source_heads_update AFTER UPDATE ON editorial_source_heads BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_source_versions_insert AFTER INSERT ON editorial_source_versions BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_source_versions_update AFTER UPDATE ON editorial_source_versions BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_source_controls_insert AFTER INSERT ON editorial_source_controls BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
CREATE TRIGGER IF NOT EXISTS editorial_source_controls_update AFTER UPDATE ON editorial_source_controls BEGIN UPDATE editorial_meta SET revision=revision+1 WHERE singleton=1; END;
