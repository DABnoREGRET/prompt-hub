# Changelog

All notable changes to **Prompt Hub** are documented in this file.

## [1.1.2] - 2026-12-15
### Added
- **Cloudflare Workers + D1 Backend Runtime (`server/src/worker.ts`, `server/wrangler.toml`, `server/src/db/d1.ts`)**: Ported the Express REST API to Cloudflare Workers using `nodejs_compat` and `httpServerHandler` (`cloudflare:node`), backed by Cloudflare D1 (`prompthub-db`, previously deployed on a Workers subdomain now decommissioned) with optional Hyperdrive/PostgreSQL support (`server/src/workerRuntime.ts`, `runWithRequestDb` via `AsyncLocalStorage`) and automatic cold-start migration/seeding.
- **Worker-Safe Database, Migrations & Crypto Isolation**: Split PGlite out of `server/src/db/client.ts` into `server/src/db/pglite.ts` and added `server/src/db/pglite.worker-stub.ts` plus `server/src/utils/iconv-lite.worker-stub.ts` aliased in `wrangler.toml`. Added `EMBEDDED_MIGRATIONS` and `D1_EMBEDDED_MIGRATIONS` in `server/src/db/migrations.embedded.ts`, guarded `import.meta.url` when bundled, and added native Web Crypto PBKDF2-SHA256 hashing (`server/src/utils/password.ts`, `server/src/services/auth.service.ts`) in Worker runtime so auth/seeding stay well within Worker CPU limits.
- **Cloudflare Deploy Workflow & Docs**: Added `.github/workflows/deploy-worker.yml`, `dev:worker` / `deploy:worker` npm scripts, and Cloudflare Workers + D1 deployment documentation in `IMPLEMENTATION_GUIDE.md` and `README.md`; configured GitHub Actions `VITE_API_BASE_URL` for Workers `/api` (later detached when the shared Cloudflare deployment was removed).

### Fixed
- **Comments Endpoint on Deployed Backend (`GET/POST /api/entries/:id/comments`)**: Migrated backend hosting from the stale Render `dev` service (which lacked PR `#29` routes and returned `Route GET /api/entries/18/comments not found` and `Route POST /api/entries/8/comments not found`) to Cloudflare Workers + D1 running current `main` routes and the `003_comments` migration.
- **Serverless Env & Rate Limiter Compatibility**: Converted `server/src/config/env.ts` to resolve Cloudflare Worker bindings dynamically via `setWorkerEnv`, and replaced `express-rate-limit`'s default `setInterval`-based `MemoryStore` with `TimerFreeMemoryStore` plus `cf-connecting-ip` key extraction in `server/src/middlewares/rateLimiter.ts`.

### Testing
- Added `server/tests/worker.test.ts` verifying `EMBEDDED_MIGRATIONS` parity with `migrations/*.sql`, `wrangler.toml` `nodejs_compat`/D1/alias configuration, D1 SQL translation and boolean parameter normalization, Worker PBKDF2-SHA256 verification, Hyperdrive connection resolution, and end-to-end Worker middleware execution including `GET /api/entries/18/comments` and `POST/GET /api/entries/8/comments`.
- Verified **29 test files / 107 tests** passing (client 13 files / 42 tests, server 16 files / 65 tests), TypeScript typechecks, and production builds.

## [1.1.1] - 2026-12-15
### Fixed
- **AI Dock Button Positioning & Hover Behavior**: Updated `AiAssistantPanel` (`client/src/components/entries/AiAssistantPanel.tsx`) so the floating `AI Panel` launcher button always remains anchored at the bottom-right corner (`fixed bottom-4 right-4 rounded-md px-3.5 py-2.5`) regardless of the active drawer dock setting (`left`, `right`, or `bottom`), instead of relocating to left/right vertical midpoints. Removed `btn-tactile` and `hover:border-[var(--p-accent)]` from the floating launcher button to eliminate all hover transform/border effects, and updated its accessible label to `Dockable AI Assistant launcher`.
- **Entry Comments Endpoint Verification (`POST /api/entries/:id/comments`)**: Verified `GET /api/entries/:id/comments` and `POST /api/entries/:id/comments` route registration in `server/src/routes/entries.routes.ts` and seeded entry behavior (e.g., `/api/entries/8/comments`). Confirmed `Route POST /api/entries/8/comments not found` occurs only on deployments still running pre-`PR #29` `dev` builds; redeploying from `main` resolves the 404 in production.

### Changed
- **Release & Deployment Flow Consolidation (post-`1.1.0`)**: Retired the `prod` branch and consolidated CI/CD and Render auto-deploy on `main` (`render.yaml`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`), added `.github/workflows/release.yml` to generate GitHub Releases from `CHANGELOG.md`, and bumped workspace package versions (`package.json`, `client/package.json`, `server/package.json`) to `1.1.1`.
- **Documentation & Presentation Refresh**: Updated `README.md`, `IMPLEMENTATION_GUIDE.md`, `docs/PROMPT_HUB_FULL_DOCUMENTATION.md`, `docs/PRESENTATION_NOTES.md`, and rebuilt `docs/PromptHub-Presentation.pptx`.

### Testing
- Added floating bottom-right position and no-hover-class assertions across `right`/`left`/`bottom` dock transitions in `client/tests/ai-assistant.test.tsx`.
- Added explicit `GET` and `POST /api/entries/8/comments` integration test coverage against seeded entry `#8` in `server/tests/comments.test.ts`.
- Verified **28 test files / 101 tests** passing (client 13 files / 42 tests, server 15 files / 59 tests), TypeScript typechecks, and production builds.

## [1.1.0] - 2026-12-08
### Added
- **Entry Comment Section (`PR #29`)**: New `comments` table (migration `003_comments.sql`) with `GET/POST /api/entries/:id/comments`. Listing is public but respects entry visibility (`403` on private entries for non-viewers); creating requires authentication and trims content to 1–2000 characters (`422` on blank). Frontend `EntryComments` component mounted on the entry detail page with loading/empty/error states, authenticated comment form, and sign-in CTA for guests.
- **Search by Author Username (`PR #29`)**: `GET /api/entries?q=` now also matches `users.username` case-insensitively (`ILIKE`) alongside title, description, content, and tags — typing an author's username in Explore returns that author's posts. Pagination count query joins `users` accordingly.
- **Custom Language in Entry Form (`PR #29`)**: The `Language` select on `/new` and `/entries/:id/edit` gains a `Custom language...` option that reveals a free-text input (max 40 characters, lowercased by existing Zod schemas on both client and server), so authors are no longer restricted to the predefined language list.
### Testing
- Added `server/tests/comments.test.ts`, `server/tests/entry-search-author.test.ts`, `server/tests/entry-custom-language.test.ts`, `client/tests/entry-comments.test.tsx`, `client/tests/entry-custom-language.test.tsx`. Suite now totals **28 test files / 100 tests** (server 15/58, client 13/42).

## [1.0.1] - 2026-11-29

### Added
- **Email or Username Login (`PR #18`)**: Single `Email or Username` login input box supporting case-insensitive authentication by either email or username (`findUserRowByEmailOrUsername`, updated Zod validation on client and server).
- **OWASP Top 10 & LLM Top 10 Security Hardening (`PR #19`)**: Strict `helmet` CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store` on `/api/auth/*` and `/api/admin/*`, Nginx CSP & `Permissions-Policy`, HS256 JWT pinning, production 12-round bcrypt + constant-time login timing equalization, fail-fast `assertProductionSecrets`, scoped `/api` & `/api/ai` rate limiters, SSRF URL guards (`isSafePublicHttpUrl`, `assertAllowedOutboundUrl`), `<untrusted_content>` prompt-injection isolation, redacted security audit logger (`logSecurityEvent`), automated test suite (`server/tests/owasp-top10.test.ts`), and compliance matrix (`docs/OWASP_TOP_10.md`).
- **OpenRouter Free-Only AI Integration (`PR #20`, `PR #21`)**: Integrated OpenRouter (`openrouter/free` and `*:free` models strictly enforced via `isFreeOpenRouterModel` / `resolveFreeOpenRouterModel`) as the primary AI Vault Assistant provider with resilient JSON fence extraction, null-field tolerance, automatic free-router retries, Gemini fallback, deterministic heuristic fallback, and `OpenRouter Free AI` UI attribution.
- **Architecture & Documentation Sync (`PR #22`)**: Updated `SPEC.md`, `FUNCTIONAL_SPECIFICATION.md`, `CAPABILITY_MAP.md`, `docs/DATABASE_SCHEMA.md` (7-table ERD with `curated_skills`), `IMPLEMENTATION_GUIDE.md`, `README.md`, `docs/PRESENTATION_NOTES.md`, and added `ADR-005`.

## [1.0.0] - 2026-11-29

### Added
- **Core Vault (`SNIPPET`, `PROMPT`, `SKILL`)**: Full CRUD REST API (`/api/entries`) and React SPA supporting reusable code snippets, parameterized `{{variable}}` AI prompts, and copy-paste `SKILL.md` blueprints with `PUBLIC`/`PRIVATE` visibility.
- **Structured Prompt & `SKILL.md` Previewer**: Dedicated `EntryContentPreview` component with YAML frontmatter manifest cards, highlighted `{{variable}}` tokens, line/character/token telemetry, `Formatted Preview` vs line-numbered `Raw Source` modes, and Explore card `Quick Preview` modal.
- **Curated AI Harness Skills Directory (`/skills` & `/skills/:slug`)**: Public directory and dedicated detail pages (`GET /api/curated-skills/:slugOrId`) featuring verified AI harness repositories, CLI install commands, one-click `Copy SKILL.md` / `Download SKILL.md`, and Admin CRUD management.
- **Interactive Prompt Playground & AI Vault Assistant**: Live `{{variable}}` interpolation for prompts and parameterized skills plus `/api/ai/analyze` (`explain`, `improve`, `suggest-tags`) with Gemini API integration and deterministic offline fallback.
- **Authentication, RBAC & Admin Console (`/admin`)**: `bcryptjs` password hashing, stateless Bearer JWT auth, `helmet` security headers, `express-rate-limit` on auth routes, Platform Telemetry (`GET /api/admin/stats`), Workspace Accounts moderation (`GET /api/admin/users`, `PATCH /api/admin/users/:id/status` with self-deactivation protection), and Vault Taxonomy Topic CRUD.
- **Saved Bookmarks (`/bookmarks`)**: Dedicated bookmarks view with type filtering and instant optimistic unbookmarking.
- **Dual Dark/Light Studio UI**: Creative dark-default (`#0f1f10` + `#c6f19d`) and crisp light studio themes using `Funnel Display`, `Funnel Sans`, and `DM Mono`.
- **Docker & Cloud Deployment**: Multi-stage Node 22 Alpine API `Dockerfile`, multi-stage Nginx `client/Dockerfile` + `client/nginx.conf`, full `docker-compose.yml` (`postgres:16-alpine` + `api` + `web`), Render Blueprint (`render.yaml`), and GitHub Actions CI + GitHub Pages workflows.
- **Presentation Deck & Documentation**: 5-slide presentation deck (`docs/PromptHub-Presentation.pptx`), ADRs, ERD, Functional & Technical Specifications, and Implementation Guide.
