const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.TOLAB_DB || path.join(__dirname, 'data', 'tolab.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS sources (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL CHECK (type IN ('government','university','website')),
  name        TEXT NOT NULL,
  url         TEXT NOT NULL,
  country     TEXT,                -- ISO code, NULL = global
  language    TEXT DEFAULT 'en',   -- main language of the source pages
  trust       INTEGER DEFAULT 3,   -- 1..5
  crawl_urls  TEXT DEFAULT '[]',   -- JSON array of pages the collector may fetch
  active      INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS countries (
  code     TEXT PRIMARY KEY,
  name     TEXT NOT NULL,          -- JSON i18n
  region   TEXT,
  currency TEXT
);
CREATE TABLE IF NOT EXISTS majors (
  slug  TEXT PRIMARY KEY,
  name  TEXT NOT NULL,             -- JSON i18n
  field TEXT
);
CREATE TABLE IF NOT EXISTS country_majors (
  country   TEXT NOT NULL REFERENCES countries(code),
  major     TEXT NOT NULL REFERENCES majors(slug),
  languages TEXT DEFAULT 'en',     -- comma list of teaching languages
  levels    TEXT DEFAULT 'bachelor,master',
  PRIMARY KEY (country, major)
);
CREATE TABLE IF NOT EXISTS universities (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  country TEXT NOT NULL REFERENCES countries(code),
  name    TEXT NOT NULL,
  url     TEXT NOT NULL,
  UNIQUE (country, name)
);
CREATE TABLE IF NOT EXISTS university_majors (
  university INTEGER NOT NULL REFERENCES universities(id),
  major      TEXT NOT NULL REFERENCES majors(slug),
  PRIMARY KEY (university, major)
);
CREATE TABLE IF NOT EXISTS facts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  country     TEXT NOT NULL REFERENCES countries(code),
  major       TEXT REFERENCES majors(slug),      -- optional: fact specific to a major
  category    TEXT NOT NULL CHECK (category IN
              ('admission','tuition','housing','residency','work','scholarships','life','doctorate','recognition')),
  text        TEXT NOT NULL,                      -- JSON i18n
  source_id   TEXT REFERENCES sources(id),
  source_url  TEXT,                               -- exact page the fact came from
  confidence  TEXT DEFAULT 'sample' CHECK (confidence IN ('sample','verified','auto')),
  status      TEXT DEFAULT 'published' CHECK (status IN ('published','pending','rejected')),
  origin      TEXT DEFAULT 'manual' CHECK (origin IN ('manual','auto')),
  fingerprint TEXT UNIQUE,                        -- dedupe key for auto facts
  verified_at TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_facts_country ON facts(country, status);
CREATE TABLE IF NOT EXISTS raw_docs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id  TEXT NOT NULL REFERENCES sources(id),
  url        TEXT NOT NULL,
  hash       TEXT NOT NULL,
  title      TEXT,
  fetched_at TEXT DEFAULT (datetime('now')),
  UNIQUE (url, hash)
);
`);

// ---- Migrations (idempotent) ----
// facts.nationality: comma-separated ISO codes the fact applies to; NULL = applies to everyone.
if (!db.prepare("SELECT 1 FROM pragma_table_info('facts') WHERE name='nationality'").get()) {
  db.exec('ALTER TABLE facts ADD COLUMN nationality TEXT');
}
db.exec(`
CREATE TABLE IF NOT EXISTS language_tests (
  slug     TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  language TEXT NOT NULL,           -- language the test certifies (en, de, fr, es, zh)
  purpose  TEXT NOT NULL,           -- JSON i18n: what it is / format
  accepted TEXT NOT NULL,           -- JSON i18n: where it is typically accepted, visa caveats
  url      TEXT NOT NULL,
  confidence TEXT DEFAULT 'sample'
);`);

// Run fn inside a transaction.
function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}


// Agent activity: run log and inquiry log (question text only, no user identity).
db.exec(`
CREATE TABLE IF NOT EXISTS agent_runs (id INTEGER PRIMARY KEY, agent TEXT NOT NULL, started_at TEXT DEFAULT CURRENT_TIMESTAMP,
  sources INTEGER, pages INTEGER, new_facts INTEGER, failed INTEGER);
CREATE TABLE IF NOT EXISTS inquiries (id INTEGER PRIMARY KEY, asked_at TEXT DEFAULT CURRENT_TIMESTAMP, agent TEXT, country TEXT,
  question TEXT, answered INTEGER NOT NULL DEFAULT 0);
-- Anonymous demand signals ("tell me when documented", "interested in the application service"): kind + country + topic only, no identity.
CREATE TABLE IF NOT EXISTS interest (id INTEGER PRIMARY KEY, at TEXT DEFAULT CURRENT_TIMESTAMP, kind TEXT NOT NULL, country TEXT, topic TEXT);
`);


// News, university rankings, per-country forum, and documented cost tiers.
db.exec(`
CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY, country TEXT, kind TEXT NOT NULL DEFAULT 'decision',   -- decision | university
  title TEXT NOT NULL, summary TEXT, url TEXT NOT NULL, source_name TEXT, published_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending', confidence TEXT NOT NULL DEFAULT 'auto', created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  severity TEXT NOT NULL DEFAULT 'normal', effective_date TEXT, expires_at TEXT);   -- severity: urgent | important | normal (set by a human reviewer only)
CREATE INDEX IF NOT EXISTS idx_news ON news(status, published_at);
CREATE TABLE IF NOT EXISTS university_rankings (
  id INTEGER PRIMARY KEY, country TEXT NOT NULL, uni_name TEXT NOT NULL,          -- exact universities.name
  system TEXT NOT NULL, subject TEXT, rank_text TEXT NOT NULL, year INTEGER, source_url TEXT,
  UNIQUE (country, uni_name, system, subject, year));
CREATE TABLE IF NOT EXISTS forum_posts (
  id INTEGER PRIMARY KEY, country TEXT NOT NULL, parent_id INTEGER, nickname TEXT NOT NULL, body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published', reports INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_forum ON forum_posts(country, status, parent_id);
CREATE TABLE IF NOT EXISTS country_costs (
  country TEXT PRIMARY KEY, tier TEXT NOT NULL,            -- free | low | mid | high : only where documented
  source_id TEXT, note TEXT);
`);

for (const [col, def] of [['severity', "TEXT NOT NULL DEFAULT 'normal'"], ['effective_date', 'TEXT'], ['expires_at', 'TEXT']]) {
  if (!db.prepare("SELECT 1 FROM pragma_table_info('news') WHERE name=?").get(col)) db.exec(`ALTER TABLE news ADD COLUMN ${col} ${def}`);
}


// Migration: databases created before the 'doctorate' and 'recognition' categories carry the old CHECK constraint.
// SQLite cannot alter a CHECK, so the table is rebuilt once (rows are preserved).
{
  const cur = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='facts'").get();
  if (cur && !cur.sql.includes("'recognition'")) {
    const cols = db.prepare("SELECT name FROM pragma_table_info('facts')").all().map((c) => c.name);
    const newSql = cur.sql.replace("'scholarships','life')", "'scholarships','life','doctorate','recognition')");
    db.exec('PRAGMA foreign_keys = OFF; BEGIN;');
    try {
      db.exec('ALTER TABLE facts RENAME TO facts_old;');
      db.exec(newSql);
      const keep = cols.join(',');
      db.exec(`INSERT INTO facts (${keep}) SELECT ${keep} FROM facts_old; DROP TABLE facts_old; CREATE INDEX IF NOT EXISTS idx_facts_country ON facts(country, status); COMMIT;`);
    } catch (e) { db.exec('ROLLBACK;'); throw e; }
    db.exec('PRAGMA foreign_keys = ON;');
  }
}

module.exports = { db, tx, DB_PATH };
