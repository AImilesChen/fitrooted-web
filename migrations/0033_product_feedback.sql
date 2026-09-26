CREATE TABLE IF NOT EXISTS product_feedback (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 category TEXT NOT NULL CHECK(category IN ('suggestion','bug','content','other')),
 area TEXT NOT NULL CHECK(area IN ('my_fitrooted','progress','library','account','knowledge','shop','other')),
 message TEXT NOT NULL CHECK(length(message) BETWEEN 10 AND 2000),
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_review','resolved','dismissed')),
 resolution TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS product_feedback_user_created ON product_feedback(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS product_feedback_status_created ON product_feedback(status,created_at DESC);
