ALTER TABLE practice_attempts ADD COLUMN timer_kind TEXT NOT NULL DEFAULT 'exam';
--> statement-breakpoint
ALTER TABLE practice_attempts ADD COLUMN locale TEXT NOT NULL DEFAULT 'zh';
--> statement-breakpoint
ALTER TABLE practice_attempts ADD COLUMN paused_at INTEGER;
--> statement-breakpoint
ALTER TABLE practice_attempts ADD COLUMN paused_ms INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE practice_attempts ADD COLUMN abandoned_at INTEGER;
--> statement-breakpoint
ALTER TABLE practice_attempts ADD COLUMN review_target TEXT;
--> statement-breakpoint
DROP INDEX practice_attempts_open;
--> statement-breakpoint
CREATE UNIQUE INDEX practice_attempts_open
  ON practice_attempts(student_id) WHERE finished_at IS NULL AND abandoned_at IS NULL;
--> statement-breakpoint
ALTER TABLE practice_mistakes ADD COLUMN rechecked_at INTEGER;
--> statement-breakpoint
CREATE INDEX practice_mistakes_due ON practice_mistakes(student_id,resolved_at)
  WHERE rechecked_at IS NULL AND resolved_at IS NOT NULL;
