import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { closeDb, DbClient, getDb } from './client.js';
import {
  D1_EMBEDDED_MIGRATIONS,
  EMBEDDED_MIGRATIONS,
  type EmbeddedMigration,
} from './migrations.embedded.js';

const __filename = import.meta.url ? fileURLToPath(import.meta.url) : '';
const __dirname = __filename ? path.dirname(__filename) : '';

const MIGRATIONS_DIR = __dirname ? path.join(__dirname, 'migrations') : '';

function loadMigrations(db: DbClient): readonly EmbeddedMigration[] {
  if (db.dialect === 'sqlite') {
    return D1_EMBEDDED_MIGRATIONS;
  }
  try {
    if (MIGRATIONS_DIR && fs.existsSync(MIGRATIONS_DIR)) {
      const files = fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((file) => file.endsWith('.sql'))
        .sort();
      if (files.length > 0) {
        return files.map((file) => ({
          version: path.basename(file, '.sql'),
          sql: fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'),
        }));
      }
    }
  } catch {
    // Fall back to embedded SQL migrations in serverless runtimes without filesystem access
  }
  return EMBEDDED_MIGRATIONS;
}

export async function runMigrations(dbArg?: DbClient): Promise<string[]> {
  const db = dbArg ?? (await getDb());

  if (db.dialect === 'sqlite') {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
    `);
  } else {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(64) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  const migrations = loadMigrations(db);
  const appliedNow: string[] = [];

  for (const migration of migrations) {
    const existing = await db.query<{ version: string }>(
      'SELECT version FROM schema_migrations WHERE version = $1',
      [migration.version],
    );

    if (existing.rows.length > 0) {
      continue;
    }

    await db.exec(migration.sql);
    await db.query(
      'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
      [migration.version],
    );
    appliedNow.push(migration.version);
  }

  return appliedNow;
}

const isEntryPoint =
  Boolean(import.meta.url) &&
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isEntryPoint) {
  runMigrations()
    .then(async (applied) => {
      console.log(
        applied.length > 0
          ? `Applied migrations: ${applied.join(', ')}`
          : 'All migrations already applied.',
      );
      await closeDb();
    })
    .catch(async (err) => {
      console.error('Migration failed:', err);
      await closeDb();
      process.exit(1);
    });
}
