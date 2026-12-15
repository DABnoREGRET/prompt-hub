export interface EmbeddedMigration {
  version: string;
  sql: string;
}

export const EMBEDDED_MIGRATIONS: readonly EmbeddedMigration[] = [
  {
    version: '001_init',
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  slug VARCHAR(60) NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS entries (
  id SERIAL PRIMARY KEY,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  title VARCHAR(120) NOT NULL,
  entry_type VARCHAR(16) NOT NULL CHECK (entry_type IN ('SNIPPET', 'PROMPT')),
  language VARCHAR(40) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  visibility VARCHAR(16) NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tags (
  id SERIAL PRIMARY KEY,
  name VARCHAR(24) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS entry_tags (
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (entry_id, tag_id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, entry_id)
);

CREATE INDEX IF NOT EXISTS idx_entries_visibility_created
  ON entries (visibility, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_entries_author
  ON entries (author_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_entries_category
  ON entries (category_id);

CREATE INDEX IF NOT EXISTS idx_entries_type
  ON entries (entry_type);

CREATE INDEX IF NOT EXISTS idx_entry_tags_tag
  ON entry_tags (tag_id);

CREATE INDEX IF NOT EXISTS idx_bookmarks_entry
  ON bookmarks (entry_id);
`,
  },
  {
    version: '002_skills_and_curated_catalog',
    sql: `ALTER TABLE entries DROP CONSTRAINT IF EXISTS entries_entry_type_check;
ALTER TABLE entries ADD CONSTRAINT entries_entry_type_check CHECK (entry_type IN ('SNIPPET', 'PROMPT', 'SKILL'));

CREATE TABLE IF NOT EXISTS curated_skills (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  harness VARCHAR(60) NOT NULL,
  category VARCHAR(60) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  repo_url VARCHAR(500) NOT NULL,
  docs_url VARCHAR(500) NOT NULL DEFAULT '',
  install_command VARCHAR(255) NOT NULL DEFAULT '',
  skill_md_content TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_curated_skills_featured
  ON curated_skills (is_featured DESC, created_at DESC);
`,
  },
  {
    version: '003_comments',
    sql: `CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_entry_created
  ON comments (entry_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_author
  ON comments (author_id);
`,
  },
];

export const D1_EMBEDDED_MIGRATIONS: readonly EmbeddedMigration[] = [
  {
    version: '001_init',
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('SNIPPET', 'PROMPT', 'SKILL')),
  language TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS entry_tags (
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (entry_id, tag_id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, entry_id)
);

CREATE INDEX IF NOT EXISTS idx_entries_visibility_created
  ON entries (visibility, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_entries_author
  ON entries (author_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_entries_category
  ON entries (category_id);

CREATE INDEX IF NOT EXISTS idx_entries_type
  ON entries (entry_type);

CREATE INDEX IF NOT EXISTS idx_entry_tags_tag
  ON entry_tags (tag_id);

CREATE INDEX IF NOT EXISTS idx_bookmarks_entry
  ON bookmarks (entry_id);`,
  },
  {
    version: '002_skills_and_curated_catalog',
    sql: `CREATE TABLE IF NOT EXISTS curated_skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  harness TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  repo_url TEXT NOT NULL,
  docs_url TEXT NOT NULL DEFAULT '',
  install_command TEXT NOT NULL DEFAULT '',
  skill_md_content TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '',
  is_featured INTEGER NOT NULL DEFAULT 1,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_curated_skills_featured
  ON curated_skills (is_featured DESC, created_at DESC);`,
  },
  {
    version: '003_comments',
    sql: `CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_comments_entry_created
  ON comments (entry_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_author
  ON comments (author_id);`,
  },
];
