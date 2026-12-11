DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  family TEXT NOT NULL DEFAULT '39',
  block_l REAL NOT NULL DEFAULT 39,
  block_h REAL NOT NULL DEFAULT 19,
  block_t REAL NOT NULL DEFAULT 14,
  joint REAL NOT NULL DEFAULT 1,
  wall_height REAL NOT NULL DEFAULT 2.8,
  waste REAL NOT NULL DEFAULT 5,
  plan_blob_key TEXT,
  plan_mime TEXT,
  plan_name TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE walls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  name TEXT NOT NULL,
  length_m REAL NOT NULL,
  height_m REAL,
  openings_area REAL NOT NULL DEFAULT 0,
  boundary INTEGER NOT NULL DEFAULT 0,
  start_conn TEXT NOT NULL DEFAULT 'livre',
  end_conn TEXT NOT NULL DEFAULT 'livre',
  openings_json TEXT NOT NULL DEFAULT '[]',
  geom_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
