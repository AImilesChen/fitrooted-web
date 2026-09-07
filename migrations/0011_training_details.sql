ALTER TABLE activity_logs ADD COLUMN training_details TEXT NOT NULL DEFAULT '[]';
ALTER TABLE plans ADD COLUMN source_review_id TEXT;
