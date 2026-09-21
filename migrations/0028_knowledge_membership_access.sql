PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS knowledge_access_policies (
 article_slug TEXT PRIMARY KEY,
 access_tier TEXT NOT NULL CHECK(access_tier IN ('public','preview','member')),
 trial_available INTEGER NOT NULL DEFAULT 0 CHECK(trial_available IN (0,1)),
 version INTEGER NOT NULL DEFAULT 1,
 updated_at TEXT NOT NULL
);

INSERT OR REPLACE INTO knowledge_access_policies(article_slug,access_tier,trial_available,version,updated_at) VALUES
 ('strength-and-cardio','preview',1,1,'2026-09-21T00:00:00.000Z'),
 ('two-days-a-week','preview',1,1,'2026-09-21T00:00:00.000Z'),
 ('balanced-meals','preview',1,1,'2026-09-21T00:00:00.000Z'),
 ('restart-after-break','preview',0,1,'2026-09-21T00:00:00.000Z'),
 ('realistic-fat-loss','member',0,1,'2026-09-21T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS knowledge_conversion_events (
 id TEXT PRIMARY KEY,
 article_slug TEXT NOT NULL,
 event_type TEXT NOT NULL CHECK(event_type IN ('paywall_view','login_click','pricing_click')),
 viewer_status TEXT NOT NULL CHECK(viewer_status IN ('guest','setup','trial','expired')),
 created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS knowledge_conversion_event_time ON knowledge_conversion_events(created_at,event_type);
