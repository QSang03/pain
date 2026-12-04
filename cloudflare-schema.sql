CREATE TABLE IF NOT EXISTS guide_builds (
  guide_id TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS guide_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guide_login_attempts (
  ip_hash TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
