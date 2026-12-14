CREATE TABLE practice_attempts (
  id TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  title TEXT NOT NULL,
  questions TEXT NOT NULL,
  answers TEXT NOT NULL DEFAULT '{}',
  question_index INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  score INTEGER,
  total INTEGER,
  report TEXT,
  submission_key TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX practice_attempts_open
  ON practice_attempts(student_id) WHERE finished_at IS NULL;
--> statement-breakpoint
CREATE INDEX practice_attempts_history
  ON practice_attempts(student_id, finished_at DESC, id DESC);
--> statement-breakpoint
CREATE TABLE practice_mistakes (
  student_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  part_index INTEGER NOT NULL,
  attempt_id TEXT NOT NULL REFERENCES practice_attempts(id),
  miss_count INTEGER NOT NULL DEFAULT 1,
  missed_at INTEGER NOT NULL,
  resolved_at INTEGER,
  PRIMARY KEY (student_id, question_id, part_index)
);
--> statement-breakpoint
CREATE INDEX practice_mistakes_review
  ON practice_mistakes(student_id, resolved_at, missed_at DESC, question_id, part_index);
--> statement-breakpoint
CREATE UNIQUE INDEX practice_attempts_legacy
  ON practice_attempts(student_id) WHERE mode = 'legacy';
