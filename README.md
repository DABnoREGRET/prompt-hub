# Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault

A collaborative developer vault to store, categorize, search, preview, test, and share reusable code snippets (`SNIPPET`), parameterized `{{variable}}` AI prompts (`PROMPT`), copy-paste `SKILL.md` agent workflows (`SKILL`), and curated plugins for AI coding harnesses.

## Live Deployment

- **Frontend (GitHub Pages):** https://dabnoregret.github.io/prompt-hub/
- **Backend API:** Currently detached / not deployed (previous shared Cloudflare Worker and D1 database were removed). Run locally or self-host via Docker Compose (`docker compose up --build`) or connect your own deployment via `VITE_API_BASE_URL`.

## Features

- **Entry Comments**: Public comment section on every entry detail page (`GET/POST /api/entries/:id/comments`) — guests can read comments on public entries, signed-in users can post (1–2000 chars), private-entry comments stay restricted to the author/admin.
- **Author Search**: Explore search (`q`) matches entry title, description, content, tags **and author username** — type an author's username to surface all posts by that author (case-insensitive).
- **Custom Language on Entry Form**: The `Language` dropdown includes a `Custom language...` option with a free-text field, so entries are not limited to the predefined language list.
- **Dark & Light Studio Themes**: Dual evening dark (`#0f1f10` + `#c6f19d` accent) and crisp light studio grades powered by `Funnel Display`, `Funnel Sans`, and `DM Mono` with persisted preference.
- **Structured Prompt & `SKILL.md` Previewer**: Automatic YAML frontmatter manifest rendering, highlighted `{{variable}}` chips, line/token telemetry, `Formatted Preview` vs line-numbered `Raw Source` modes, and instant **Quick Preview** modal on Explore cards.
- **Curated AI Harness Skills Directory (`/skills` & `/skills/:slug`)**: Public catalog and dedicated skill detail pages maintained by Admins via `/admin`, featuring popular MCP plugins and agent skill repositories, CLI install commands, documentation links, and `SKILL.md` starters.
- **Interactive Prompt Playground & OpenRouter Free AI Vault Assistant**: Live `{{variable}}` substitution preview plus `/api/ai/analyze` (`explain`, `improve`, `suggest-tags`) powered by **OpenRouter free-only models** (`openrouter/free` / `*:free`), optional Google Gemini fallback, and deterministic offline heuristic analyzer.
- **Email or Username Login & RBAC (`/admin`)**: Single-box email-or-username sign-in supporting `GUEST`, `USER` (vault CRUD, private entries, `/bookmarks`, AI assistant), and `ADMIN` (Platform Telemetry, Curated Harness Skills CRUD, Taxonomy Topics, Workspace Account activation/deactivation).
- **OWASP Top 10 Security Hardening**: Strict `helmet` CSP (`frame-ancestors 'none'`), HS256 JWT pinning, 12-round production `bcryptjs` with timing-equalized login, scoped API/auth/AI rate limiters, SSRF URL guards, `<untrusted_content>` prompt-injection isolation, `Cache-Control: no-store` on sensitive routes, and redacted security audit logging ([docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md)).

## Tech Stack

| Layer | Technology | Hosting |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router (`HashRouter`), Zod | GitHub Pages / Nginx Docker |
| **Backend** | Node.js 22 / Cloudflare Workers (`nodejs_compat`), Express, TypeScript, Zod, `bcryptjs` / Web Crypto PBKDF2, `jsonwebtoken`, `helmet`, `express-rate-limit` | Cloudflare Workers + D1 / Docker |
| **AI Provider** | OpenRouter (`openrouter/free` & `*:free` only), optional Gemini fallback, offline heuristic | OpenRouter API |
| **Database** | Cloudflare D1 (`prompthub-db` in prod), PostgreSQL 16 (`pg` in Docker; `@electric-sql/pglite` locally) | Cloudflare D1 / Postgres Docker |
| **Testing & CI** | Vitest, Supertest, React Testing Library (29 test files, 107 tests), GitHub Actions | GitHub Actions |

## Quick Start (Docker Compose — Full Stack)

Run PostgreSQL 16, Express API (auto-migrated & auto-seeded), and Nginx-served React SPA in one command:

```bash
docker compose up --build
```

- **Web App (Nginx + `/api` proxy):** `http://localhost:8080`
- **API Direct:** `http://localhost:4000/api/health`

To stop and remove containers:

```bash
docker compose down
```

## Quick Start (Local Development without Docker)

### 1. Prerequisites
- **Node.js** `>= 20` (tested on `v22+`) and **npm** `>= 10`
- *(Optional)* PostgreSQL 16 if setting `USE_PGLITE=false`; by default `USE_PGLITE=true` runs embedded PostgreSQL locally with zero external setup.

### 2. Clone & Install
```bash
git clone https://github.com/DABnoREGRET/prompt-hub.git
cd prompt-hub
npm install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```
Review `.env` (see [`.env.example`](./.env.example) for descriptions). Set `OPENROUTER_API_KEY` (with `OPENROUTER_MODEL=openrouter/free`) to enable live free-tier OpenRouter analysis, or leave blank to use the built-in offline analyzer.

### 4. Initialize Database & Seed Demo Data
```bash
npm run db:migrate
npm run db:seed
```

**Seeded Demo Accounts (Sign in with either Username or Email):**
| Role | Username | Email | Password |
|---|---|---|---|
| `ADMIN` | `admin` | `admin@prompthub.dev` | `Admin123!` |
| `USER` | `dabber` | `dab@prompthub.dev` | `PromptHub123!` |
| `USER` | `sonpham` | `son@prompthub.dev` | `PromptHub123!` |
| `USER` | `phananh` | `phan@prompthub.dev` | `PromptHub123!` |

### 5. Run Frontend & Backend
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api` (`GET /api/health`, `GET /api/curated-skills`)

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Run client and server concurrently in watch mode |
| `npm run dev:worker` | Run Cloudflare Workers local dev server (`wrangler dev`) |
| `npm run deploy:worker` | Deploy backend Worker (`server/src/worker.ts`) to Cloudflare |
| `npm run db:migrate` | Apply PostgreSQL schema migrations (`001`–`003`) |
| `npm run db:seed` | Seed demo users, categories, tags, entries, and curated harness skills |
| `npm test` | Run backend integration tests (65) and frontend component tests (42) |
| `npm run lint` | Lint client and server codebases |
| `npm run typecheck` | Run TypeScript type checking across workspaces |
| `npm run build` | Build production bundles for client and server |
| `docker compose up --build` | Launch containerized Postgres 16 + API + Nginx frontend stack |

## Documentation & Release Artifacts

- [Changelog (`v1.0.0` – `v1.1.2`)](./CHANGELOG.md)
- [Presentation Deck (`docs/PromptHub-Presentation.pptx`)](./docs/PromptHub-Presentation.pptx) & [Speaker Notes](./docs/PRESENTATION_NOTES.md)
- [Capability Map](./CAPABILITY_MAP.md)
- [V1 Technical Specification](./SPEC.md)
- [Functional Specification](./FUNCTIONAL_SPECIFICATION.md)
- [Implementation & Deployment Guide](./IMPLEMENTATION_GUIDE.md)
- [OWASP Top 10 Security Matrix](./docs/OWASP_TOP_10.md)
- [Database Schema & ERD](./docs/DATABASE_SCHEMA.md)
- [Architecture Decision Records (`ADR-001`..`ADR-006`)](./docs/decisions/)

## Team & Module Ownership

| Member | GitHub | Role & Owned Modules |
|---|---|---|
| **Dabber** | `@DABnoREGRET` | Project Manager & Tech Lead — DB foundation, Entries CRUD & search API, Detail/Prompt Playground & Editor, OpenRouter Free AI Assistant, Docker/CI/CD & Cloud Deployment |
| **Son Pham** | `@SonPham15` | Backend Engineer — Authentication (email/username login, `bcryptjs` + HS256 JWT), RBAC middleware, Categories/Tags & Curated Skills API, Admin moderation API & OWASP Top 10 hardening |
| **Nguyễn Phan Anh** | `@phanh1475` | Frontend Engineer — React/Tailwind app shell, Dark Mode studio UI overhaul, Structured Prompt/`SKILL.md` Previewer, Curated Skills Directory & Detail pages, Bookmarks & Admin Console UI |
