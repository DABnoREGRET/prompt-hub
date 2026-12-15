import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import type { DbClient, QueryResult, QueryResultRow } from './client.js';

export function createPgliteClient(dataDir?: string): DbClient {
  const isMemory = !dataDir || dataDir === 'memory://';
  if (!isMemory) {
    fs.mkdirSync(path.resolve(dataDir), { recursive: true });
  }

  const pglite = isMemory ? new PGlite() : new PGlite(path.resolve(dataDir));
  let txQueue: Promise<unknown> = Promise.resolve();

  const client: DbClient = {
    async query<R extends QueryResultRow = QueryResultRow>(
      sql: string,
      params: unknown[] = [],
    ): Promise<QueryResult<R>> {
      const result = await pglite.query<R>(sql, params);
      return {
        rows: result.rows,
        rowCount: result.affectedRows ?? result.rows.length,
      };
    },
    async exec(sql: string): Promise<void> {
      await pglite.exec(sql);
    },
    async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
      // PGlite executes on a single connection; serialize transactions to avoid nested BEGIN conflicts.
      const run = async () => {
        await pglite.exec('BEGIN');
        try {
          const out = await fn(client);
          await pglite.exec('COMMIT');
          return out;
        } catch (err) {
          await pglite.exec('ROLLBACK');
          throw err;
        }
      };

      const next = txQueue.then(run, run);
      txQueue = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    },
    async close(): Promise<void> {
      await pglite.close();
    },
  };

  return client;
}
