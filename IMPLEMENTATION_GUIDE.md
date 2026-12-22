# Implementation & Deployment Guide — Prompt Hub

Reference spec: [SPEC.md](./SPEC.md) | Database schema: [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Security: [docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md) | Changelog: [CHANGELOG.md](./CHANGELOG.md)

## 1. System Architecture

Prompt Hub supports both **cloud deployment** (GitHub Pages + Cloudflare Workers + Cloudflare D1 / Hyperdrive, or optional Render) and **self-hosted Docker deployment** (`docker-compose.yml` with Nginx + Node 22 API + PostgreSQL 16).

```mermaid
flowchart LR
  User["Developer Browser"] -->|HTTPS Static Assets| Pages["GitHub Pages / Nginx Container (client/)"]
  Pages -->|HTTPS REST + Bearer JWT| API["Cloudflare Workers / Node Container (server/ Express API)"]
  API -->|SQL via D1 / Hyperdrive / pg| PG["Cloudflare D1 (prompthub-db) / PostgreSQL 16"]
  API -.->|Free Models Only| OpenRouter["OpenRouter API (openrouter/free & *:free)"]
```

### Deployment Endpoints
- **GitHub Pages Frontend:** `https://dabnoregret.github.io/prompt-hub/`
- **Backend API:** Currently detached / not deployed (previous shared Cloudflare Worker & D1 resources were decommissioned). Configure your own host via GitHub Repository Variable `VITE_API_BASE_URL`.

### Cross-Origin Authentication Design
Because GitHub Pages (`https://<owner>.github.io`) and Cloudflare Workers (`https://<worker>.<subdomain>.workers.dev`) reside on different sites, third-party cookies are blocked by modern browsers. Prompt Hub uses stateless HS256-pinned `Authorization: Bearer <jwt>` headers with explicit CORS origin whitelisting (`CORS_ORIGIN`) and `Cache-Control: no-store` on auth/admin responses — see [ADR-003](./docs/decisions/ADR-003-jwt-auth-and-rbac.md) and [ADR-006](./docs/decisions/ADR-006-cloudflare-workers-and-d1-backend.md).

## 2. Backend Layered Structure (`server/src/`)

Every backend module strictly separates HTTP transport, validation, business logic, and SQL persistence:

1. **`routes/` & `worker.ts`**: `worker.ts` + `workerRuntime.ts` bridge Cloudflare Workers (`nodejs_compat` + `httpServerHandler` from `cloudflare:node`) into the Express `apiRouter` (`/health`, `/auth`, `/categories`, `/tags`, `/entries` incl. `/:id/comments` & `/:id/bookmark`, `/bookmarks`, `/ai`, `/curated-skills`, `/admin`), composing `authenticate`, `requireRole`, `validateBody`, `createAuthRateLimiter`, and `createAiRateLimiter`.
2. **`middlewares/`**:
   - `auth.ts`: Verifies HS256-pinned JWT Bearer token, enforces `users.is_active`, attaches `req.user`, and logs `RBAC_ACCESS_DENIED` / `AUTH_DEACTIVATED_BLOCKED` security events.
   - `validate.ts`: Validates `req.body` and `req.query` via Zod, returning standardized `422 VALIDATION_ERROR`.
   - `rateLimiter.ts`: Scoped `express-rate-limit` guards using a timer-free `TimerFreeMemoryStore` and `cf-connecting-ip` key extraction for `/api`, `/api/auth/login|register`, and `/api/ai/analyze`.
   - `errorHandler.ts`: Centralized Express error handler mapping `AppError` and unexpected faults to `{ error: { code, message, details? } }`.
3. **`controllers/`**: Extracts validated inputs and returns consistent JSON responses + HTTP status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
4. **`services/`**: Enforces ownership rules, entry-visibility checks for comments (private entries only for author/admin), self-deactivation protection, timing-equalized email-or-username authentication, tag normalization, and OpenRouter free-only AI orchestration (`isFreeOpenRouterModel`, `resolveFreeOpenRouterModel`).
5. **`models/`, `db/` & `utils/`**: Parameterized SQL queries via `db/client.ts` (`d1.ts` for Cloudflare D1, `pg.Pool` for Hyperdrive/Docker, `pglite.ts` locally), embedded SQL migrations (`migrations.embedded.ts`), Web Crypto PBKDF2-SHA256 / `bcryptjs` password hashing (`password.ts`), SSRF URL guards (`urlSecurity.ts`), and redacted audit logging (`securityLogger.ts`).

## 3. Frontend Architecture (`client/src/`)

1. **`api/`**: Centralized `fetch` wrapper (`client.ts`) injecting `VITE_API_BASE_URL` and the JWT token, normalizing API errors into typed exceptions, and exposing domain modules (`auth.api.ts`, `entries.api.ts`, `curatedSkills.api.ts`, `admin.api.ts`, `ai.api.ts`).
2. **`context/`**: `AuthContext.tsx` (session hydration via `/api/auth/me`), `ThemeContext.tsx` (Dark/Light studio theme persistence), and `ToastContext.tsx`.
3. **`pages/` & `components/`**:
   - `ExploreShellPage`, `EntryDetailPage`, `EntryFormPage`, `MyVaultPage`, `BookmarksPage`, `CuratedSkillsPage`, `CuratedSkillDetailPage`, `AdminCuratedSkillsPage`, `LoginPage` (Email or Username single box), `RegisterPage`.
   - `EntryContentPreview`: YAML frontmatter manifest card, highlighted `{{variable}}` badges, token/line telemetry, and `Formatted Preview` / `Raw Source` modes.
   - `EntryPreviewCard`: Quick Preview modal dialog, frontmatter `name:` chip, copy action, and optimistic bookmarking.
   - Uses `HashRouter` so deep links (e.g., `/#/entries/12`, `/#/skills/anthropic-official-agent-skills`) never 404 on GitHub Pages.

## 4. Docker Deployment Guide (`docker-compose.yml`)

Prompt Hub ships with production multi-stage Dockerfiles:
- **Backend API (`Dockerfile`)**: Multi-stage `node:22-alpine` build running as non-root `node` user on port `4000` with `HEALTHCHECK` against `/api/health`.
- **Frontend Web (`client/Dockerfile` + `client/nginx.conf`)**: Multi-stage `node:22-alpine` Vite build served by `nginx:1.27-alpine` on port `80` with CSP, `Permissions-Policy`, `X-Frame-Options: DENY`, and reverse proxy `/api/` -> `http://api:4000/api/`.
- **Database (`db` service)**: `postgres:16-alpine` with health check and persistent named volume `prompthub_pgdata`.

### Running with Docker Compose
```bash
# Optional: set production secrets in shell or local .env
export JWT_SECRET="$(openssl rand -hex 32)"
export OPENROUTER_API_KEY="your-openrouter-key"
export OPENROUTER_MODEL="openrouter/free"

docker compose up --build -d

# Check container health
docker compose ps
curl -s http://localhost:8080/api/health
```

## 5. Cloud Deployment Guide: GitHub Pages + Cloudflare Workers (or Render)

### A. Backend on Cloudflare Workers + D1 (`prompthub-db`)
1. Provision D1 (`npx wrangler d1 create prompthub-db`) and bind `DB` in [`server/wrangler.toml`](./server/wrangler.toml) (or switch to PostgreSQL via `[[hyperdrive]]`).
2. Set Worker secrets in Cloudflare (`npx wrangler secret put <NAME>` inside `server/`):
   - `JWT_SECRET` (random 32+ char secret; validated by `assertProductionSecrets`)
   - `OPENROUTER_API_KEY` (optional; enables live OpenRouter free-only models)
   - `GEMINI_API_KEY` (optional secondary fallback)
3. Deploy with `npm run deploy:worker` (or configure `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` GitHub Actions secrets for `.github/workflows/deploy-worker.yml`). Live URL: `https://prompthub-api.<your-subdomain>.workers.dev/api`.
4. Ensure GitHub Repository Variable `VITE_API_BASE_URL` is set to `https://prompthub-api.<your-subdomain>.workers.dev/api` and `CORS_ORIGIN` in `server/wrangler.toml` matches `https://dabnoregret.github.io`.

### B. Alternative: Backend & Database on Render
1. Push repository containing `render.yaml` to GitHub.
2. In Render Dashboard, create a Blueprint pointing to the repository:
   - Provisions a Managed PostgreSQL database (`prompthub-db`).
   - Provisions the Node.js Web Service (`prompthub-api`) with:
     - **Build Command**: `npm install --include=dev && npm run build --workspace=server`
     - **Start Command**: `npm run start --workspace=server` (`AUTO_MIGRATE=true`, `AUTO_SEED=true`)
     - **Health Check Path**: `/api/health`
3. Set secrets in Render Environment Variables (never commit to git):
   - `NODE_ENV=production`
   - `USE_PGLITE=false`
   - `DATABASE_URL` (auto-linked from Render PostgreSQL)
   - `JWT_SECRET` (random 32+ char secret; validated by `assertProductionSecrets` on boot)
   - `CORS_ORIGIN=https://dabnoregret.github.io`
   - `OPENROUTER_API_KEY` (optional; enables live OpenRouter free-only models)
   - `OPENROUTER_MODEL=openrouter/free` (enforced to `openrouter/free` or `*:free`)
   - `GEMINI_API_KEY` (optional secondary fallback; leave empty to use OpenRouter or offline heuristic analyzer)

### C. Frontend on GitHub Pages
1. `client/vite.config.ts` sets `base: process.env.VITE_BASE_PATH || '/'` (`'/prompt-hub/'` in GitHub Actions).
2. In GitHub Repository **Settings → Secrets and variables → Actions → Variables**, configure:
   - `VITE_API_BASE_URL` = `https://<your-api-host>/api`
3. In **Settings → Pages**, set **Source** to **GitHub Actions**.
4. Pushing to `dev` or `main` triggers `.github/workflows/deploy-pages.yml`, publishing live to `https://dabnoregret.github.io/prompt-hub/`.
5. Pushing to `main` (including merges from `dev`) triggers `.github/workflows/release.yml`: it reads the newest `## [x.y.z]` section at the top of `CHANGELOG.md`, and if `vx.y.z` has no GitHub Release yet, creates one titled `Prompt Hub vx.y.z` with all CHANGELOG sections newer than the previous release tag plus a `compare` link. Bump `CHANGELOG.md` (and the three `package.json` versions) in the same PR to cut a release.
