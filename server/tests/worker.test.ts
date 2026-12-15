import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { setWorkerEnv } from '../src/config/env.js';
import { createPgliteClient, DbClient } from '../src/db/client.js';
import {
  createD1Client,
  translatePgSqlToSqlite,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
} from '../src/db/d1.js';
import { D1_EMBEDDED_MIGRATIONS, EMBEDDED_MIGRATIONS } from '../src/db/migrations.embedded.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import {
  createWorkerDb,
  createWorkerRequestMiddleware,
  resetWorkerBootstrapForTests,
  type WorkerBindings,
} from '../src/workerRuntime.js';

describe('Cloudflare Workers Runtime & Comments Hotfix', () => {
  let backingDb: DbClient | null = null;

  afterEach(() => {
    setWorkerEnv(null);
    resetWorkerBootstrapForTests();
  });

  afterAll(async () => {
    if (backingDb) {
      await backingDb.close();
      backingDb = null;
    }
  });

  it('keeps embedded Worker SQL migrations in sync with migrations/*.sql files', () => {
    const migrationsDir = path.resolve(process.cwd(), 'src/db/migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    expect(EMBEDDED_MIGRATIONS.map((m) => `${m.version}.sql`)).toEqual(files);
    for (const migration of EMBEDDED_MIGRATIONS) {
      const diskSql = fs.readFileSync(
        path.join(migrationsDir, `${migration.version}.sql`),
        'utf8',
      );
      expect(migration.sql.trim()).toBe(diskSql.trim());
    }
  });

  it('configures wrangler.toml with nodejs_compat, D1 binding, and PGlite Worker stub alias', () => {
    const wranglerToml = fs.readFileSync(
      path.resolve(process.cwd(), 'wrangler.toml'),
      'utf8',
    );
    expect(wranglerToml).toContain('main = "src/worker.ts"');
    expect(wranglerToml).toContain('compatibility_flags = ["nodejs_compat"]');
    expect(wranglerToml).toContain('binding = "DB"');
    expect(wranglerToml).toContain('database_name = "prompthub-db"');
    expect(wranglerToml).toContain('"@electric-sql/pglite" = "./src/db/pglite.worker-stub.ts"');
    expect(D1_EMBEDDED_MIGRATIONS.map((m) => m.version)).toEqual([
      '001_init',
      '002_skills_and_curated_catalog',
      '003_comments',
    ]);
  });

  it('translates PostgreSQL syntax to SQLite/D1 and normalizes boolean bindings', async () => {
    const translated = translatePgSqlToSqlite(
      `SELECT COALESCE(ARRAY_AGG(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL), '{}') AS tags,
              COUNT(DISTINCT b.user_id)::int AS cnt
       FROM entries e
       WHERE (e.title ILIKE $1 OR '$1' = '$1') AND e.author_id = $2::int`,
    );
    expect(translated).toContain("COALESCE(GROUP_CONCAT(DISTINCT t.name), '') AS tags");
    expect(translated).toContain('COUNT(DISTINCT b.user_id) AS cnt');
    expect(translated).toContain('e.title LIKE ?1');
    expect(translated).toContain("'$1' = '$1'");
    expect(translated).toContain('e.author_id = ?2');

    let capturedSql = '';
    let capturedParams: unknown[] = [];
    const fakeD1: D1DatabaseLike = {
      prepare(query: string): D1PreparedStatementLike {
        capturedSql = query;
        const stmt: D1PreparedStatementLike = {
          bind(...values: unknown[]) {
            capturedParams = values;
            return stmt;
          },
          async all<T>() {
            return { results: [{ id: 1 } as T], meta: { changes: 1 } };
          },
          async run() {
            return { meta: { changes: 1 } };
          },
        };
        return stmt;
      },
      async batch() {
        return [];
      },
    };

    const client = createD1Client(fakeD1);
    await client.query(
      'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
      [true, 7],
    );
    expect(capturedSql).toContain('is_active = ?1');
    expect(capturedSql).toContain("strftime('%Y-%m-%dT%H:%M:%fZ','now')");
    expect(capturedParams).toEqual([1, 7]);
  });

  it('uses PBKDF2-SHA256 in Worker runtime and verifies both PBKDF2 and bcrypt hashes', async () => {
    setWorkerEnv({ NODE_ENV: 'production' });
    const workerHash = await hashPassword('PromptHub123!');
    expect(workerHash.startsWith('pbkdf2$100000$')).toBe(true);
    expect(await verifyPassword('PromptHub123!', workerHash)).toBe(true);
    expect(await verifyPassword('WrongPass999!', workerHash)).toBe(false);
  });

  it('prefers Hyperdrive connection string with ssl=false over DATABASE_URL', () => {
    const factory = vi.fn().mockReturnValue({} as DbClient);
    createWorkerDb(
      {
        HYPERDRIVE: { connectionString: 'postgres://hyperdrive-local/prompthub' },
        DATABASE_URL: 'postgres://fallback-origin/prompthub',
      },
      factory,
    );

    expect(factory).toHaveBeenCalledWith('postgres://hyperdrive-local/prompthub', {
      ssl: false,
      max: 1,
    });
  });

  it('serves Express routes including GET/POST /api/entries/:id/comments via Worker middleware and closes per-request DB', async () => {
    backingDb = createPgliteClient('memory://');
    let closeCalls = 0;

    const requestScopedFactory = (): DbClient => ({
      query: (sql, params) => backingDb!.query(sql, params),
      exec: (sql) => backingDb!.exec(sql),
      transaction: (fn) => backingDb!.transaction(fn),
      close: async () => {
        closeCalls += 1;
      },
    });

    const bindings: WorkerBindings = {
      NODE_ENV: 'test',
      USE_PGLITE: 'false',
      AUTO_MIGRATE: 'true',
      AUTO_SEED: 'true',
      JWT_SECRET: 'worker-test-secret-key-at-least-32-chars-long',
      CORS_ORIGIN: 'https://dabnoregret.github.io',
    };

    const app = createApp({
      beforeApi: createWorkerRequestMiddleware(() => bindings, requestScopedFactory),
    });

    setWorkerEnv(bindings);
    const health = await request(app)
      .get('/api/health')
      .set('Origin', 'https://dabnoregret.github.io');
    expect(health.status).toBe(200);
    expect(health.headers['access-control-allow-origin']).toBe('https://dabnoregret.github.io');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'dab@prompthub.dev',
      password: 'PromptHub123!',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    // Seeded entry 18 is PRIVATE owned by dabber — route exists and authorizes owner
    const entry18Comments = await request(app)
      .get('/api/entries/18/comments')
      .set('Authorization', `Bearer ${token}`);
    expect(entry18Comments.status).toBe(200);
    expect(entry18Comments.body.comments).toEqual([]);

    // Seeded entry 8 is PUBLIC — create and fetch comment
    const createdComment = await request(app)
      .post('/api/entries/8/comments')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Cloudflare Worker comment check' });
    expect(createdComment.status).toBe(201);
    expect(createdComment.body.comment).toMatchObject({
      entryId: 8,
      authorUsername: 'dabber',
      content: 'Cloudflare Worker comment check',
    });

    const listedEntry8 = await request(app).get('/api/entries/8/comments');
    expect(listedEntry8.status).toBe(200);
    expect(listedEntry8.body.comments).toHaveLength(1);

    expect(closeCalls).toBeGreaterThanOrEqual(5);
  });
});
