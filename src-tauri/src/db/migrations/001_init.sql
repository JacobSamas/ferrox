CREATE TABLE collections (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  parent_id   TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE requests (
  id            TEXT PRIMARY KEY,
  collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  method        TEXT NOT NULL DEFAULT 'GET',
  url           TEXT NOT NULL DEFAULT '',
  headers       TEXT NOT NULL DEFAULT '[]',
  body_type     TEXT NOT NULL DEFAULT 'none',
  body          TEXT,
  auth_type     TEXT NOT NULL DEFAULT 'none',
  auth_config   TEXT NOT NULL DEFAULT '{}',
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE environments (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  is_active  INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE env_variables (
  id             TEXT PRIMARY KEY,
  environment_id TEXT NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
  key            TEXT NOT NULL,
  value          TEXT NOT NULL DEFAULT '',
  is_secret      INTEGER NOT NULL DEFAULT 0,
  is_enabled     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE history (
  id          TEXT PRIMARY KEY,
  request_id  TEXT,
  method      TEXT NOT NULL,
  url         TEXT NOT NULL,
  status      INTEGER,
  duration_ms INTEGER,
  request_snapshot  TEXT NOT NULL,
  response_snapshot TEXT,
  executed_at INTEGER NOT NULL
);

CREATE INDEX idx_requests_collection ON requests(collection_id);
CREATE INDEX idx_env_variables_env ON env_variables(environment_id);
CREATE INDEX idx_history_executed ON history(executed_at DESC);
