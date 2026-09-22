PRAGMA foreign_keys = ON;

INSERT OR REPLACE INTO knowledge_access_policies(article_slug,access_tier,trial_available,version,updated_at) VALUES
 ('getting-started','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('strength-and-cardio','preview',1,2,'2026-09-22T00:00:00.000Z'),
 ('two-days-a-week','preview',1,2,'2026-09-22T00:00:00.000Z'),
 ('home-equipment','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('balanced-meals','preview',1,2,'2026-09-22T00:00:00.000Z'),
 ('restart-after-break','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('realistic-fat-loss','member',0,2,'2026-09-22T00:00:00.000Z'),
 ('staying-consistent','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('short-workouts','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('walking-start','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('measure-effort','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('busy-week','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('exercise-buddy','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('track-without-weight','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('food-labels','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('progress-gradually','member',0,2,'2026-09-22T00:00:00.000Z'),
 ('choose-enjoyable-exercise','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('warm-up-cool-down','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('stretching-role','member',0,2,'2026-09-22T00:00:00.000Z'),
 ('desk-movement-breaks','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('beginner-tai-chi','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('qigong-basics','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-in-routine','member',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-baduanjin','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-class-check','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-short-break','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-desk-prompts','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-evening-routine','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-meal-building','public',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-soups-rice','preview',0,2,'2026-09-22T00:00:00.000Z'),
 ('wellness-meal-prep','member',0,2,'2026-09-22T00:00:00.000Z');

CREATE TABLE knowledge_conversion_events_v2 (
 id TEXT PRIMARY KEY,
 article_slug TEXT NOT NULL,
 event_type TEXT NOT NULL CHECK(event_type IN ('paywall_view','login_click','pricing_click','article_ai_open','source_open','next_step_open','next_step_saved')),
 viewer_status TEXT NOT NULL CHECK(viewer_status IN ('guest','setup','trial','expired','member')),
 created_at TEXT NOT NULL
);

INSERT INTO knowledge_conversion_events_v2(id,article_slug,event_type,viewer_status,created_at)
 SELECT id,article_slug,event_type,viewer_status,created_at FROM knowledge_conversion_events;

DROP TABLE knowledge_conversion_events;
ALTER TABLE knowledge_conversion_events_v2 RENAME TO knowledge_conversion_events;
CREATE INDEX knowledge_conversion_event_time ON knowledge_conversion_events(created_at,event_type);
