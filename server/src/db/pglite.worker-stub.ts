/**
 * Stub aliased for `@electric-sql/pglite` in `wrangler.toml` so Cloudflare Worker bundles
 * exclude the ~10 MB PGlite WASM binary and use Hyperdrive / PostgreSQL instead.
 */
export class PGlite {
  constructor() {
    throw new Error(
      'PGlite is disabled in Cloudflare Workers; configure HYPERDRIVE or DATABASE_URL with USE_PGLITE=false.',
    );
  }
}
