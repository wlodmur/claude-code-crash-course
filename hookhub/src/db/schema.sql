CREATE TABLE IF NOT EXISTS hooks (
  id               INTEGER PRIMARY KEY,
  repo             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name             TEXT NOT NULL,
  description      TEXT NOT NULL,
  category         TEXT NOT NULL,
  stars            INTEGER,
  pushed_at        TEXT,
  archived         INTEGER NOT NULL DEFAULT 0,
  stats_updated_at TEXT
);

CREATE TABLE IF NOT EXISTS hook_events (
  hook_id INTEGER NOT NULL REFERENCES hooks(id) ON DELETE CASCADE,
  event   TEXT NOT NULL,
  PRIMARY KEY (hook_id, event)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS hook_tags (
  hook_id INTEGER NOT NULL REFERENCES hooks(id) ON DELETE CASCADE,
  tag     TEXT NOT NULL,
  PRIMARY KEY (hook_id, tag)
) WITHOUT ROWID;
