CREATE TABLE IF NOT EXISTS tbt_users (
 login TEXT PRIMARY KEY,
 role TEXT NOT NULL CHECK(role IN ('student','faculty')),
 password_hash TEXT NOT NULL,
 full_name TEXT, grade TEXT, department TEXT,
 failures INT DEFAULT 0 NOT NULL, last_failure TIMESTAMPTZ,
 CHECK(role='faculty' OR (department IS NOT NULL AND grade IS NOT NULL AND full_name IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS tbt_sessions (
 token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES tbt_users(login) ON DELETE CASCADE,
 expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS tbt_attempts (
 id UUID PRIMARY KEY,
 student TEXT NOT NULL REFERENCES tbt_users(login),
 week INT4 NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('weekly','mixed','review')),
 plan JSONB NOT NULL,
 answers JSONB NOT NULL DEFAULT '[]',
 score INT4 NOT NULL DEFAULT 0,
 started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 finished_at TIMESTAMPTZ,
 INDEX (student,week,started_at)
);
