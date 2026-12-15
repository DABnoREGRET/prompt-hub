import type { RequestHandler } from 'express';
import { assertProductionSecrets, env, setWorkerEnv } from './config/env.js';
import { createPgPoolClient, DbClient, runWithRequestDb } from './db/client.js';
import { createD1Client, type D1DatabaseLike } from './db/d1.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';

export interface WorkerBindings extends Record<string, unknown> {
  DB?: D1DatabaseLike;
  HYPERDRIVE?: {
    connectionString: string;
  };
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  CORS_ORIGIN?: string;
  NODE_ENV?: string;
  AUTO_MIGRATE?: string;
  AUTO_SEED?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  GEMINI_API_KEY?: string;
}

let bootstrapPromise: Promise<void> | null = null;

/** Resets per-isolate Worker bootstrap state (used in automated tests). */
export function resetWorkerBootstrapForTests(): void {
  bootstrapPromise = null;
}

/** Resolves a request-scoped DbClient preferring Cloudflare D1, then Hyperdrive, then DATABASE_URL. */
export function createWorkerDb(
  bindings: WorkerBindings,
  dbFactory: typeof createPgPoolClient = createPgPoolClient,
): DbClient {
  if (bindings.DB) {
    return createD1Client(bindings.DB);
  }
  const hyperdriveUrl = bindings.HYPERDRIVE?.connectionString;
  if (hyperdriveUrl) {
    // Hyperdrive terminates TLS to origin Postgres; the local binding socket is plain TCP.
    return dbFactory(hyperdriveUrl, { ssl: false, max: 1 });
  }
  const databaseUrl = bindings.DATABASE_URL || env.DATABASE_URL;
  return dbFactory(databaseUrl, { max: 1 });
}

export async function ensureWorkerBootstrap(db: DbClient): Promise<void> {
  if (!env.AUTO_MIGRATE && !env.AUTO_SEED) {
    return;
  }
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      if (env.AUTO_MIGRATE) {
        await runMigrations(db);
      }
      if (env.AUTO_SEED) {
        await seedDatabase(db);
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  await bootstrapPromise;
}

/**
 * Express middleware binding Cloudflare Worker env + request-scoped PostgreSQL/Hyperdrive
 * client to each incoming request and closing the pool once the HTTP response finishes.
 */
export function createWorkerRequestMiddleware(
  getBindings: () => WorkerBindings,
  dbFactory: typeof createPgPoolClient = createPgPoolClient,
): RequestHandler {
  return async (_req, res, next) => {
    const bindings = getBindings();
    setWorkerEnv(bindings);

    let db: DbClient | null = null;
    try {
      assertProductionSecrets(env);
      db = createWorkerDb(bindings, dbFactory);

      let closed = false;
      const closeOnce = () => {
        if (closed || !db) return;
        closed = true;
        void db.close();
      };
      res.once('finish', closeOnce);
      res.once('close', closeOnce);

      await ensureWorkerBootstrap(db);
      runWithRequestDb(db, () => next());
    } catch (err) {
      if (db) {
        void db.close();
      }
      next(err);
    }
  };
}
