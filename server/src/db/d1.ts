import type { DbClient, QueryResult, QueryResultRow } from './client.js';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{
    results?: T[];
    meta?: { changes?: number };
  }>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch<T = unknown>(statements: D1PreparedStatementLike[]): Promise<T[]>;
}

function transformSqlOutsideQuotes(
  sql: string,
  transformChunk: (chunk: string) => string,
): string {
  let out = '';
  let i = 0;
  let chunkStart = 0;

  while (i < sql.length) {
    if (sql[i] === "'") {
      if (i > chunkStart) {
        out += transformChunk(sql.slice(chunkStart, i));
      }
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") {
          j += 2;
          continue;
        }
        if (sql[j] === "'") {
          j += 1;
          break;
        }
        j += 1;
      }
      out += sql.slice(i, j);
      i = j;
      chunkStart = j;
    } else {
      i += 1;
    }
  }

  if (chunkStart < sql.length) {
    out += transformChunk(sql.slice(chunkStart));
  }
  return out;
}

/** Translates Prompt Hub's PostgreSQL query syntax into SQLite/Cloudflare D1 SQL. */
export function translatePgSqlToSqlite(sql: string): string {
  const withGroupConcat = sql.replace(
    /COALESCE\(ARRAY_AGG\(DISTINCT\s+t\.name\)\s+FILTER\s+\(WHERE\s+t\.name\s+IS\s+NOT\s+NULL\),\s*'\{\}'\)/gi,
    "COALESCE(GROUP_CONCAT(DISTINCT t.name), '')",
  );

  return transformSqlOutsideQuotes(withGroupConcat, (chunk) =>
    chunk
      .replace(/::(int|text|boolean|bigint)\b/gi, '')
      .replace(/\$(\d+)/g, '?$1')
      .replace(/\bILIKE\b/gi, 'LIKE')
      .replace(/\bNOW\(\)/gi, "strftime('%Y-%m-%dT%H:%M:%fZ','now')"),
  );
}

export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let start = 0;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        i += 1;
        continue;
      }
      inSingleQuote = !inSingleQuote;
    } else if (ch === ';' && !inSingleQuote) {
      const stmt = sql.slice(start, i).trim();
      if (stmt) {
        statements.push(stmt);
      }
      start = i + 1;
    }
  }

  const tail = sql.slice(start).trim();
  if (tail) {
    statements.push(tail);
  }
  return statements;
}

function normalizeParams(params: unknown[]): unknown[] {
  return params.map((value) => {
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (value instanceof Date) return value.toISOString();
    if (value === undefined) return null;
    return value;
  });
}

export function createD1Client(d1: D1DatabaseLike): DbClient {
  const client: DbClient = {
    dialect: 'sqlite',
    async query<R extends QueryResultRow = QueryResultRow>(
      sql: string,
      params: unknown[] = [],
    ): Promise<QueryResult<R>> {
      const translated = translatePgSqlToSqlite(sql);
      const bound = normalizeParams(params);
      const prepared = d1.prepare(translated);
      const stmt = bound.length > 0 ? prepared.bind(...bound) : prepared;
      const res = await stmt.all<R>();
      const rows = res.results ?? [];
      return {
        rows,
        rowCount: res.meta?.changes ?? rows.length,
      };
    },
    async exec(sql: string): Promise<void> {
      const statements = splitSqlStatements(sql);
      if (statements.length === 0) return;
      await d1.batch(statements.map((stmt) => d1.prepare(stmt)));
    },
    async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
      return fn(client);
    },
    async close(): Promise<void> {
      // D1 binding is managed by the Cloudflare Workers runtime.
    },
  };

  return client;
}
