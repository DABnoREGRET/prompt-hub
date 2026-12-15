import { AsyncLocalStorage } from 'node:async_hooks';
import pg from 'pg';
import { env } from '../config/env.js';
import { createPgliteClient } from './pglite.js';

export { createPgliteClient } from './pglite.js';

export interface QueryResultRow {
  [column: string]: unknown;
}

export interface QueryResult<R extends QueryResultRow = QueryResultRow> {
  rows: R[];
  rowCount: number;
}

export interface DbClient {
  readonly dialect?: 'postgres' | 'sqlite';
  query<R extends QueryResultRow = QueryResultRow>(
    sql: string,
    params?: unknown[],
  ): Promise<QueryResult<R>>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Determines whether PostgreSQL connections should enable TLS (external Render hosts or sslmode=require). */
export function shouldUseSsl(connectionString: string): boolean {
  if (process.env.DB_SSL === 'true') return true;
  if (process.env.DB_SSL === 'false') return false;
  return (
    connectionString.includes('.render.com') ||
    connectionString.includes('sslmode=require')
  );
}

export function createPgPoolClient(
  connectionString: string,
  options?: { ssl?: boolean; max?: number },
): DbClient {
  const useSsl = options?.ssl ?? shouldUseSsl(connectionString);
  const pool = new pg.Pool({
    connectionString,
    ...(options?.max !== undefined ? { max: options.max } : {}),
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });

  const wrapRunner = (runner: pg.Pool | pg.PoolClient): DbClient => ({
    async query<R extends QueryResultRow = QueryResultRow>(
      sql: string,
      params: unknown[] = [],
    ): Promise<QueryResult<R>> {
      const result = await runner.query<R>(sql, params);
      return {
        rows: result.rows,
        rowCount: result.rowCount ?? result.rows.length,
      };
    },
    async exec(sql: string): Promise<void> {
      await runner.query(sql);
    },
    async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
      const pgClient = await pool.connect();
      try {
        await pgClient.query('BEGIN');
        const out = await fn(wrapRunner(pgClient));
        await pgClient.query('COMMIT');
        return out;
      } catch (err) {
        await pgClient.query('ROLLBACK');
        throw err;
      } finally {
        pgClient.release();
      }
    },
    async close(): Promise<void> {
      await pool.end();
    },
  });

  return wrapRunner(pool);
}

const requestDbStorage = new AsyncLocalStorage<DbClient>();

/** Binds a request-scoped DbClient (used by Cloudflare Workers Hyperdrive requests). */
export function runWithRequestDb<T>(db: DbClient, fn: () => T): T {
  return requestDbStorage.run(db, fn);
}

let activeDb: DbClient | null = null;

export async function getDb(): Promise<DbClient> {
  const scoped = requestDbStorage.getStore();
  if (scoped) {
    return scoped;
  }

  if (activeDb) {
    return activeDb;
  }

  if (env.USE_PGLITE) {
    activeDb = createPgliteClient(env.PGLITE_DATA_DIR);
  } else {
    activeDb = createPgPoolClient(env.DATABASE_URL);
  }

  return activeDb;
}

export function setDbForTests(client: DbClient | null): void {
  activeDb = client;
}

export async function closeDb(): Promise<void> {
  if (activeDb) {
    const target = activeDb;
    activeDb = null;
    await target.close();
  }
}
