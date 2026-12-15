-- Omega GFI 3.0 — reference schema for the ingestion store.
-- NOT deployed with the web app: the public build ships a frozen JSON snapshot.
-- This DDL documents the relational form the pipeline models, for anyone who wants
-- to run the ingestion as a scheduled service instead of a build step.
-- Portable across SQLite and PostgreSQL (drop SERIAL/TEXT differences as needed).

CREATE TABLE competition (
  id            TEXT PRIMARY KEY,          -- e.g. 'e-e0', 'w-jpn-j1-league'
  name          TEXT NOT NULL,
  country       TEXT NOT NULL,
  country_code  TEXT NOT NULL,
  category      TEXT NOT NULL,             -- Europe | South America | North America | Asia
  tier          INTEGER NOT NULL DEFAULT 1,
  has_xg        INTEGER NOT NULL DEFAULT 0,
  source        TEXT NOT NULL,
  source_file   TEXT NOT NULL
);

CREATE TABLE team (
  id            TEXT PRIMARY KEY,          -- '<competition_id>~<slug>'
  competition_id TEXT NOT NULL REFERENCES competition(id),
  name          TEXT NOT NULL,
  UNIQUE (competition_id, name)
);

CREATE TABLE match (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  competition_id TEXT NOT NULL REFERENCES competition(id),
  season        TEXT NOT NULL,             -- provider season code, e.g. '2627'
  kickoff_date  TEXT NOT NULL,             -- ISO date
  kickoff_time  TEXT,
  home_team_id  TEXT NOT NULL REFERENCES team(id),
  away_team_id  TEXT NOT NULL REFERENCES team(id),
  home_goals    INTEGER,                   -- NULL until played
  away_goals    INTEGER,
  home_xg       REAL,
  away_xg       REAL,
  referee       TEXT,
  status        TEXT NOT NULL DEFAULT 'scheduled',  -- scheduled | played | postponed
  source        TEXT NOT NULL,                       -- odds-file | schedule
  UNIQUE (competition_id, kickoff_date, home_team_id, away_team_id)
);

CREATE TABLE price (
  match_id      INTEGER NOT NULL REFERENCES match(id),
  bookmaker     TEXT NOT NULL,
  market        TEXT NOT NULL,             -- 1x2 | ou25 | ah
  home          REAL, draw REAL, away REAL,
  captured_at   TEXT NOT NULL,
  is_closing    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (match_id, bookmaker, market, captured_at)
);

CREATE TABLE rating (
  competition_id TEXT NOT NULL REFERENCES competition(id),
  team_id        TEXT NOT NULL REFERENCES team(id),
  as_of          TEXT NOT NULL,
  attack         REAL NOT NULL,
  defence        REAL NOT NULL,
  matches_used   INTEGER NOT NULL,
  league_mu      REAL NOT NULL,
  home_advantage REAL NOT NULL,
  PRIMARY KEY (competition_id, team_id, as_of)
);

CREATE TABLE streak (
  team_id        TEXT NOT NULL REFERENCES team(id),
  condition      TEXT NOT NULL,            -- o05 | o25 | u25 | btts | cs | unbeaten ...
  scope          TEXT NOT NULL,            -- all | home | away
  length         INTEGER NOT NULL,
  as_of          TEXT NOT NULL,
  historical_pct REAL NOT NULL,
  sample         INTEGER NOT NULL,
  evidence       TEXT NOT NULL,            -- JSON array of match references
  PRIMARY KEY (team_id, condition, scope)
);

CREATE TABLE prediction (
  match_id       INTEGER NOT NULL REFERENCES match(id),
  created_at     TEXT NOT NULL,
  model_version  TEXT NOT NULL,
  p_home REAL NOT NULL, p_draw REAL NOT NULL, p_away REAL NOT NULL,
  p_over25 REAL, p_btts REAL,
  expected_home REAL, expected_away REAL,
  confidence     TEXT NOT NULL,            -- High | Medium | Low
  PRIMARY KEY (match_id, created_at)
);

CREATE TABLE bet_log (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  prediction_id  INTEGER NOT NULL REFERENCES prediction(match_id),
  market         TEXT NOT NULL,
  price          REAL NOT NULL,
  stake          REAL NOT NULL,
  result         TEXT,                     -- won | lost | void
  profit         REAL,
  recorded_at    TEXT NOT NULL
);

CREATE INDEX idx_match_comp_date ON match(competition_id, kickoff_date);
CREATE INDEX idx_match_home      ON match(home_team_id);
CREATE INDEX idx_match_away      ON match(away_team_id);
CREATE INDEX idx_price_match     ON price(match_id);
