DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS analysis_results;

CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT,
  sentiment TEXT,
  category TEXT,
  priority INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_priority ON feedback(priority DESC);
CREATE INDEX idx_created ON feedback(created_at DESC);

CREATE TABLE analysis_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  total_feedback INTEGER,
  positive_count INTEGER,
  negative_count INTEGER,
  neutral_count INTEGER,
  high_priority_count INTEGER,
  analyzed_at TEXT DEFAULT (datetime('now'))
);