# ADR-006: Cloudflare Workers and D1 Backend Hosting

## Status
Accepted

## Date
2026-12-15

## Context
The Render `prompthub-api-dev` deployment tracked the pre-PR `#29` `dev` branch and suffered cold-start latency and branch drift, returning `404 Route GET/POST /api/entries/:id/comments not found` even after comments were merged on `main`. Additionally, running the backend on Cloudflare Workers removes free-tier sleep delays and keeps edge latency low in APAC.

## Decision
1. **Cloudflare Workers Runtime (`server/src/worker.ts`, `server/wrangler.toml`)**: Run the existing Express API on Cloudflare Workers via `nodejs_compat` and `httpServerHandler` (`cloudflare:node`), resolving Worker bindings dynamically (`setWorkerEnv`) and replacing `setInterval`-based rate-limit storage with `TimerFreeMemoryStore`.
2. **Cloudflare D1 (`prompthub-db`) with Hyperdrive/PostgreSQL Compatibility**: Add `createD1Client` (`server/src/db/d1.ts`) translating PostgreSQL `$1`, `ILIKE`, `NOW()`, `::int`/`::text`, and `ARRAY_AGG` queries to SQLite/D1 alongside `D1_EMBEDDED_MIGRATIONS`, while keeping Hyperdrive/`pg` and local `PGlite` (`server/src/db/pglite.ts`) fully supported and aliasing `@electric-sql/pglite` and `iconv-lite` out of Worker bundles.
3. **Worker-Safe Password Hashing**: Use native Web Crypto PBKDF2-SHA256 (`100,000` iterations) inside Worker isolates so auth and seeding stay well within Worker CPU budgets, while preserving `bcryptjs` for Node/Docker/tests.

## Consequences
- Production API (`https://prompthub-api.<subdomain>.workers.dev/api`) can run on Cloudflare Workers + D1 (`prompthub-db`) with zero cold-start sleep and automated schema migration/seeding. (The original shared Cloudflare Worker and D1 database have been exported and decommissioned; provide a standalone `database_id` in `server/wrangler.toml` if redeploying.)
- GitHub Pages `VITE_API_BASE_URL` points to the Cloudflare Workers `/api` URL; Docker Compose and `render.yaml` remain available for self-hosted or PostgreSQL-based deployments.
