# Prompt Hub — Full Compiled Documentation

> Compiled automatically from the Prompt Hub repository documentation set.
> Source of truth: individual Markdown files in the repository root and `docs/`.
> Compiled: 2026-12-15

## Table of Contents

1. [README — Overview, Quick Start & Team](#readme-overview-quick-start-team)
2. [V1 Technical Specification](#v1-technical-specification)
3. [Functional Specification](#functional-specification)
4. [Capability Map](#capability-map)
5. [Implementation & Deployment Guide](#implementation-deployment-guide)
6. [Changelog](#changelog)
7. [Original Course Requirement](#original-course-requirement)
8. [Database Schema & ERD](#database-schema-erd)
9. [OWASP Top 10 Security Matrix](#owasp-top-10-security-matrix)
10. [Presentation Notes](#presentation-notes)
11. [ADR-001 Monorepo & Tech Stack](#adr-001-monorepo-tech-stack)
12. [ADR-002 PostgreSQL with PGlite Fallback](#adr-002-postgresql-with-pglite-fallback)
13. [ADR-003 JWT Auth & RBAC](#adr-003-jwt-auth-rbac)
14. [ADR-004 GitHub Pages & Render Hosting](#adr-004-github-pages-render-hosting)
15. [ADR-005 OpenRouter Free Models & OWASP Hardening](#adr-005-openrouter-free-models-owasp-hardening)
16. [ADR-006 Cloudflare Workers & D1 Backend](#adr-006-cloudflare-workers-d1-backend)

---

<!-- SOURCE: README.md -->

# README — Overview, Quick Start & Team

## Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault

A collaborative developer vault to store, categorize, search, preview, test, and share reusable code snippets (`SNIPPET`), parameterized `{{variable}}` AI prompts (`PROMPT`), copy-paste `SKILL.md` agent workflows (`SKILL`), and curated plugins for AI coding harnesses.

### Live Deployment

- **Frontend (GitHub Pages):** https://dabnoregret.github.io/prompt-hub/
- **Backend API (Cloudflare Workers):** https://prompthub-api.ketoanport2.workers.dev/api/health
- **Curated Skills API:** https://prompthub-api.ketoanport2.workers.dev/api/curated-skills

### Features

- **Entry Comments**: Public comment section on every entry detail page (`GET/POST /api/entries/:id/comments`) — guests can read comments on public entries, signed-in users can post (1–2000 chars), private-entry comments stay restricted to the author/admin.
- **Author Search**: Explore search (`q`) matches entry title, description, content, tags **and author username** — type an author's username to surface all posts by that author (case-insensitive).
- **Custom Language on Entry Form**: The `Language` dropdown includes a `Custom language...` option with a free-text field, so entries are not limited to the predefined language list.
- **Dark & Light Studio Themes**: Dual evening dark (`#0f1f10` + `#c6f19d` accent) and crisp light studio grades powered by `Funnel Display`, `Funnel Sans`, and `DM Mono` with persisted preference.
- **Structured Prompt & `SKILL.md` Previewer**: Automatic YAML frontmatter manifest rendering, highlighted `{{variable}}` chips, line/token telemetry, `Formatted Preview` vs line-numbered `Raw Source` modes, and instant **Quick Preview** modal on Explore cards.
- **Curated AI Harness Skills Directory (`/skills` & `/skills/:slug`)**: Public catalog and dedicated skill detail pages maintained by Admins via `/admin`, featuring popular MCP plugins and agent skill repositories, CLI install commands, documentation links, and `SKILL.md` starters.
- **Interactive Prompt Playground & OpenRouter Free AI Vault Assistant**: Live `{{variable}}` substitution preview plus `/api/ai/analyze` (`explain`, `improve`, `suggest-tags`) powered by **OpenRouter free-only models** (`openrouter/free` / `*:free`), optional Google Gemini fallback, and deterministic offline heuristic analyzer.
- **Email or Username Login & RBAC (`/admin`)**: Single-box email-or-username sign-in supporting `GUEST`, `USER` (vault CRUD, private entries, `/bookmarks`, AI assistant), and `ADMIN` (Platform Telemetry, Curated Harness Skills CRUD, Taxonomy Topics, Workspace Account activation/deactivation).
- **OWASP Top 10 Security Hardening**: Strict `helmet` CSP (`frame-ancestors 'none'`), HS256 JWT pinning, 12-round production `bcryptjs` with timing-equalized login, scoped API/auth/AI rate limiters, SSRF URL guards, `<untrusted_content>` prompt-injection isolation, `Cache-Control: no-store` on sensitive routes, and redacted security audit logging ([docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md)).

### Tech Stack

| Layer | Technology | Hosting |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router (`HashRouter`), Zod | GitHub Pages / Nginx Docker |
| **Backend** | Node.js 22 / Cloudflare Workers (`nodejs_compat`), Express, TypeScript, Zod, `bcryptjs` / Web Crypto PBKDF2, `jsonwebtoken`, `helmet`, `express-rate-limit` | Cloudflare Workers + D1 / Docker |
| **AI Provider** | OpenRouter (`openrouter/free` & `*:free` only), optional Gemini fallback, offline heuristic | OpenRouter API |
| **Database** | Cloudflare D1 (`prompthub-db` in prod), PostgreSQL 16 (`pg` in Docker; `@electric-sql/pglite` locally) | Cloudflare D1 / Postgres Docker |
| **Testing & CI** | Vitest, Supertest, React Testing Library (29 test files, 107 tests), GitHub Actions | GitHub Actions |

### Quick Start (Docker Compose — Full Stack)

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

### Quick Start (Local Development without Docker)

#### 1. Prerequisites
- **Node.js** `>= 20` (tested on `v22+`) and **npm** `>= 10`
- *(Optional)* PostgreSQL 16 if setting `USE_PGLITE=false`; by default `USE_PGLITE=true` runs embedded PostgreSQL locally with zero external setup.

#### 2. Clone & Install
```bash
git clone https://github.com/DABnoREGRET/prompt-hub.git
cd prompt-hub
npm install
```

#### 3. Configure Environment Variables
```bash
cp .env.example .env
```
Review `.env` (see [`.env.example`](./.env.example) for descriptions). Set `OPENROUTER_API_KEY` (with `OPENROUTER_MODEL=openrouter/free`) to enable live free-tier OpenRouter analysis, or leave blank to use the built-in offline analyzer.

#### 4. Initialize Database & Seed Demo Data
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

#### 5. Run Frontend & Backend
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api` (`GET /api/health`, `GET /api/curated-skills`)

### Available Commands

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

### Documentation & Release Artifacts

- [Changelog (`v1.0.0` – `v1.1.2`)](./CHANGELOG.md)
- [Presentation Deck (`docs/PromptHub-Presentation.pptx`)](./docs/PromptHub-Presentation.pptx) & [Speaker Notes](./docs/PRESENTATION_NOTES.md)
- [Capability Map](./CAPABILITY_MAP.md)
- [V1 Technical Specification](./SPEC.md)
- [Functional Specification](./FUNCTIONAL_SPECIFICATION.md)
- [Implementation & Deployment Guide](./IMPLEMENTATION_GUIDE.md)
- [OWASP Top 10 Security Matrix](./docs/OWASP_TOP_10.md)
- [Database Schema & ERD](./docs/DATABASE_SCHEMA.md)
- [Architecture Decision Records (`ADR-001`..`ADR-006`)](./docs/decisions/)

### Team & Module Ownership

| Member | GitHub | Role & Owned Modules |
|---|---|---|
| **Dabber** | `@DABnoREGRET` | Project Manager & Tech Lead — DB foundation, Entries CRUD & search API, Detail/Prompt Playground & Editor, OpenRouter Free AI Assistant, Docker/CI/CD & Cloud Deployment |
| **Son Pham** | `@SonPham15` | Backend Engineer — Authentication (email/username login, `bcryptjs` + HS256 JWT), RBAC middleware, Categories/Tags & Curated Skills API, Admin moderation API & OWASP Top 10 hardening |
| **Nguyễn Phan Anh** | `@phanh1475` | Frontend Engineer — React/Tailwind app shell, Dark Mode studio UI overhaul, Structured Prompt/`SKILL.md` Previewer, Curated Skills Directory & Detail pages, Bookmarks & Admin Console UI |

---

<!-- SOURCE: SPEC.md -->

# V1 Technical Specification

## Spec: Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault — V1

Source capability map: [CAPABILITY_MAP.md](./CAPABILITY_MAP.md)

### Objective

Prompt Hub is a collaborative web vault for developers and technical teams to store, organize, search, preview, test, and share reusable code snippets (`SNIPPET`), parameterized AI prompts (`PROMPT`), copy-paste `SKILL.md` agent workflows (`SKILL`), and an admin-curated directory of popular skills and plugins for AI coding harnesses.

- **Guest** visitors can browse public entries, filter/search/sort the catalog, inspect formatted YAML frontmatter and code in Quick Preview modals or detail pages, browse `/skills` and `/skills/:slug` curated harness skills, and test `{{variable}}` templates in the interactive Prompt Playground.
- **Authenticated Users (`USER`)** can sign in with email or username in the same input box, create/edit/delete their own snippets, prompts, and `SKILL.md` workflows, toggle `PUBLIC`/`PRIVATE` visibility, manage personal bookmarks (`/bookmarks`), and invoke the AI Vault Assistant (`/api/ai/analyze`).
- **Administrators (`ADMIN`)** can publish/feature/delete curated AI harness skills, manage taxonomy topics/categories, review platform telemetry, and activate/deactivate user accounts on `/admin`.

### Tech Stack

- **Frontend (`client/`)**: React 19, TypeScript 5, Vite 6, Tailwind CSS, React Router v6 (`HashRouter` for zero-config GitHub Pages deep-link support), Zod, Lucide icons, Vitest + React Testing Library.
- **Backend (`server/`)**: Node.js 22+ / Cloudflare Workers (`nodejs_compat` + `httpServerHandler`), Express 4, TypeScript 5, Cloudflare D1 (`d1.ts`), `pg` (Hyperdrive / PostgreSQL) + `@electric-sql/pglite` (embedded local PostgreSQL WASM), `bcryptjs` / Web Crypto PBKDF2-SHA256, `jsonwebtoken` (HS256 pinned), `zod`, `helmet`, `cors`, `express-rate-limit`, Vitest + Supertest.
- **AI Vault Assistant**: OpenRouter free-only models (`openrouter/free` / `*:free` enforced via `isFreeOpenRouterModel`), optional Google Gemini fallback, and deterministic offline heuristic analyzer (`AiAssistantPanel` anchored bottom-right without hover effects).
- **Database**: Cloudflare D1 (`prompthub-db` in cloud production; `postgres:16-alpine` in Docker Compose; `@electric-sql/pglite` locally).
- **Hosting & CI/CD**:
  - Frontend static bundle on **GitHub Pages** via GitHub Actions (`actions/deploy-pages@v4`) or self-hosted **Nginx 1.27 Alpine** container (`client/Dockerfile`).
  - Backend REST API + database on **Cloudflare Workers + D1** (`server/wrangler.toml`, `.github/workflows/deploy-worker.yml`), optional **Render** (`render.yaml`), or self-hosted **Docker Compose** (`Dockerfile` + `docker-compose.yml`).

### Commands

Run from repository root (npm workspaces):

```bash
# Install all workspace dependencies
npm install

# Run database migrations and seed demo data
npm run db:migrate
npm run db:seed

# Start frontend (Vite :5173) and backend (Express :4000) concurrently in dev
npm run dev

# Run or deploy the Cloudflare Workers backend
npm run dev:worker
npm run deploy:worker

# Run full containerized stack (PostgreSQL 16 + API + Nginx frontend on :8080)
docker compose up --build

# Run workspace unit and integration tests (29 files, 107 tests)
npm test

# Lint and typecheck both client and server
npm run lint
npm run typecheck

# Production build for both client and server
npm run build
```

Workspace-specific commands:

```bash
npm run dev --workspace=server
npm run dev --workspace=client
npm test --workspace=server
npm test --workspace=client
```

### Project Structure

```text
prompt-hub/
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Lint, typecheck, unit/integration tests, build
│       ├── deploy-pages.yml           # Build client/ and deploy to GitHub Pages
│       ├── deploy-worker.yml          # Deploy server/ Worker to Cloudflare Workers
│       └── release.yml                # Auto-create GitHub Releases from CHANGELOG.md
├── client/                            # React + Vite + Tailwind frontend
│   ├── Dockerfile                     # Multi-stage Vite -> Nginx 1.27 Alpine image
│   ├── nginx.conf                     # SPA routing, /api/ reverse proxy, CSP & headers
│   ├── src/
│   │   ├── api/                       # Typed fetch client + auth/entries/curatedSkills/admin/ai APIs
│   │   ├── components/                # Layout, StatusState, EntryPreviewCard, EntryContentPreview, EntryComments, PromptPlayground, AiAssistantPanel
│   │   ├── context/                   # AuthContext, ThemeContext (dark/light), ToastContext
│   │   ├── hooks/                     # Custom hooks (useDebouncedValue)
│   │   ├── pages/                     # Explore, EntryDetail, EntryForm, MyVault, Bookmarks, CuratedSkills, CuratedSkillDetail, Admin, Auth
│   │   ├── types/                     # Shared frontend TypeScript contracts
│   │   └── validation/                # Client-side Zod schemas (email-or-username login, register, entry)
│   └── tests/                         # 13 Vitest + React Testing Library specs (42 tests)
├── server/                            # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/                    # Dynamic Worker/Node env parsing & assertProductionSecrets
│   │   ├── controllers/               # HTTP request/response handlers
│   │   ├── db/                        # D1, pg/Hyperdrive & PGlite adapters, SQL + embedded migrations (001–003), seed.ts
│   │   ├── middlewares/               # auth, requireRole, zod validate, timer-free rateLimiters, errorHandler
│   │   ├── models/                    # Parameterized SQL repositories (users, categories, tags, entries, comments, curated_skills)
│   │   ├── routes/                    # Express route definitions (/health, /auth, /categories, /tags, /entries, /bookmarks, /ai, /curated-skills, /admin)
│   │   ├── services/                  # Business logic & OpenRouter free-only AI integration
│   │   ├── types/                     # Cloudflare runtime ambient declarations
│   │   ├── utils/                     # PBKDF2/bcrypt password hashing, HS256 JWT helpers, securityLogger, urlSecurity (SSRF), Worker iconv stub
│   │   ├── validators/                # Zod boundary schemas for every endpoint
│   │   ├── worker.ts                  # Cloudflare Workers fetch + httpServerHandler entrypoint
│   │   └── workerRuntime.ts           # Request-scoped D1/Hyperdrive DB binding & isolate bootstrap
│   ├── tests/                         # 16 Vitest + Supertest specs (65 tests, incl. Worker, OWASP Top 10 & Docker config)
│   └── wrangler.toml                  # Cloudflare Workers & D1 configuration
├── docs/
│   ├── DATABASE_SCHEMA.md             # 8-table ERD, DDL summary, indexes, seed inventory
│   ├── OWASP_TOP_10.md                # OWASP Top 10 (2021) & LLM Top 10 (2025) compliance matrix
│   ├── PRESENTATION_NOTES.md          # 6-slide deck outline & speaker breakdown
│   ├── PromptHub-Presentation.pptx    # Generated 6-slide presentation deck
│   └── decisions/                     # Architecture Decision Records (ADR-001..006)
├── .dockerignore                      # Excludes node_modules, dist, .env, local artifacts
├── .env.example                       # Template environment variables (no real secrets)
├── CHANGELOG.md                       # Release history (v1.0.0–v1.1.2)
├── CAPABILITY_MAP.md                  # Module ownership and dependency graph
├── Dockerfile                         # Multi-stage non-root Node 22 Alpine API image
├── FUNCTIONAL_SPECIFICATION.md        # Use cases, RBAC matrix, validation, UI states
├── IMPLEMENTATION_GUIDE.md            # Architecture, Docker, Cloudflare Workers & Pages deploy
├── README.md                          # Quick start, live URLs, scripts, team ownership
├── SPEC.md                            # This V1 technical specification
├── docker-compose.yml                 # Local full-stack Postgres 16 + API + Nginx web stack
├── package.json                       # Root npm workspace scripts
└── render.yaml                        # Optional Render Web Service + PostgreSQL Blueprint
```

### Code Style

#### Consistent REST Error Envelope & Boundary Validation

All API errors use a single JSON envelope (`{ error: { code, message, details? } }`). Validation executes at API boundaries via Zod middleware before entering services:

```typescript
// server/src/middlewares/validate.ts
import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: parsed.error.flatten().fieldErrors,
        },
      });
    }
    req.body = parsed.data;
    return next();
  };
}
```

#### Container / Presentational Split (Frontend)

Route pages manage async states (`loading`, `empty`, `error`, `success`); leaf components accept typed props and callbacks, keeping UI primitives decoupled and accessible.

### Testing Strategy

- **Backend Integration & Security (`server/tests/`, 15 files / 58 tests)**: Vitest + Supertest against in-memory `@electric-sql/pglite`:
  - Auth flows (`register`, duplicate email/username `409`, `login` by email OR username, bcrypt hash check, timing-equalized `401`, `/me` token guard, deactivated user `403`).
  - RBAC & Ownership (`403` on non-owner mutations, `403` on non-admin routes, `SELF_DEACTIVATION_FORBIDDEN` `400`).
  - Entries (`SNIPPET`, `PROMPT`, `SKILL`) CRUD, search (`q`, incl. author-username matching), filters, sort, pagination, bookmarks, categories, tags, and Curated Harness Skills (`/api/curated-skills` & `/api/curated-skills/:slugOrId`).
  - Comments (`comments.test.ts`: public list, authenticated trimmed create, `422` blank, `404` missing entry, `401` unauthenticated create, `403` private-entry access), author search (`entry-search-author.test.ts`), and custom language (`entry-custom-language.test.ts`).
  - AI Assistant (`openrouter/free` & `*:free` enforcement, JSON fence extraction, null-field resilience, deterministic heuristic fallback).
  - OWASP Top 10 verification (`owasp-top10.test.ts`: strict CSP, `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store`, HS256 pinning rejecting `alg: none`, fail-fast `assertProductionSecrets`, AI rate limiter, redacted audit logging, SSRF URL blocking).
  - Container config verification (`docker-config.test.ts`).
- **Frontend Component Tests (`client/tests/`, 13 files / 42 tests)**: Vitest + React Testing Library covering email/username login, form validation (incl. custom language), Explore search/filter/sort/URL sync, Quick Preview modal, `EntryContentPreview` YAML frontmatter & Raw Source toggle, `EntryComments`, `PromptPlayground`, `CuratedSkillDetailPage`, `BookmarksPage`, `AiAssistantPanel`, dark/light theme toggle, and `/admin` console.

### Boundaries

- **Always:**
  - Validate inputs at both frontend forms and backend API boundaries.
  - Hash passwords with `bcryptjs` (`12` rounds in production) and omit `password_hash` from all API responses.
  - Enforce ownership, role checks, SSRF URL guards, and HS256 JWT verification server-side.
  - Constrain OpenRouter calls strictly to free models (`openrouter/free` or `*:free`).
  - Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before merging PRs.
- **Ask first:**
  - Altering database schema tables or column contracts after V1 freeze.
  - Introducing paid third-party APIs or relaxing OWASP security headers.
  - Changing public REST route paths or response envelope fields.
- **Never:**
  - Commit `.env` files, database credentials, JWT secrets, or API keys to Git.
  - Log passwords, tokens, or secrets in application or audit logs.
  - Hardcode business records in frontend components instead of calling the REST API.
  - Trust client-supplied `userId` or `role` fields over the verified JWT payload.

### Success Criteria

- End-to-end flow operates across React frontend (GitHub Pages / Nginx) → Express REST API (Render / Docker) → PostgreSQL 16 database.
- Registration, email-or-username login, logout, and persistent session restoration work with hashed passwords and HS256 JWTs.
- Full `SNIPPET`, `PROMPT`, and `SKILL` (`SKILL.md`) CRUD with Structured Previewer, Quick Preview, Prompt Playground, Search, Filters, Sort, Pagination, and Bookmarks works end-to-end.
- Curated AI Harness Skills directory (`/skills`) and detail pages (`/skills/:slug`) work for guests and are manageable by `ADMIN` via `/admin`.
- All OWASP Top 10 controls are enforced and covered by automated tests (`docs/OWASP_TOP_10.md`).
- Anyone cloning the repository can run locally via `npm run dev` (`PGlite`) or full-stack via `docker compose up --build`.

### Out of Scope (Deferred to V2)

- **OAuth / Social Login (GitHub/Google)**: Deferred to keep V1 auth self-contained without external OAuth app secrets.
- **Real-time Multiplayer Editing**: Deferred; V1 focuses on single-author edits and team discovery/bookmarking.
- **Version History Diff Viewer**: Deferred; V1 tracks `updated_at` timestamps on entries without storing historical snapshots.
- **IDE / Browser Extensions**: Deferred until V1 REST API stabilizes.

---

<!-- SOURCE: FUNCTIONAL_SPECIFICATION.md -->

# Functional Specification

## Functional Specification — Prompt Hub

Reference spec: [SPEC.md](./SPEC.md) | Security matrix: [docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md)

### 1. System Overview & Actors

Prompt Hub provides a unified developer workspace for storing, categorizing, discovering, previewing, and testing reusable code snippets (`SNIPPET`), parameterized AI prompts (`PROMPT`), portable `SKILL.md` agent workflows (`SKILL`), and curated plugins for AI coding harnesses.

| Actor | Role Code | Description |
|---|---|---|
| **Guest** | `GUEST` | Unauthenticated visitor browsing public entries, inspecting formatted previews, browsing curated AI harness skills, and testing prompt templates locally in-browser |
| **Member User** | `USER` | Registered developer who owns personal/public entries (`SNIPPET`, `PROMPT`, `SKILL`), manages bookmarks, and uses the AI Vault Assistant |
| **Administrator** | `ADMIN` | Platform moderator who manages curated AI harness skills, taxonomy topics/categories, platform telemetry, entry moderation, and workspace account active status |

### 2. Role-Based Permissions Matrix

| Capability | Guest | User (`USER`) | Admin (`ADMIN`) |
|---|---|---|---|
| Browse, search, filter, sort public entries + Quick Preview modal | Allowed | Allowed | Allowed |
| View public entry detail, YAML frontmatter preview, copy/download `SKILL.md`, Prompt Playground, comments on public entries | Allowed | Allowed | Allowed |
| Post comments on entries | Denied (`401`) | Allowed (any entry they can view) | Allowed |
| Browse Curated AI Harness Skills (`/skills`) & detail pages (`/skills/:slug`) | Allowed | Allowed | Allowed |
| Register / Login (email or username) / Logout / View own profile (`/me`) | Register / Login | Logout / `/me` | Logout / `/me` |
| View private entries | Denied (`403`/`404`) | Own entries only | Own entries + moderated view |
| Create new `SNIPPET`, `PROMPT`, or `SKILL` entry | Denied (`401`) | Allowed | Allowed |
| Edit or delete an entry | Denied (`401`) | Own entries only (`403` otherwise) | Any entry |
| Bookmark / unbookmark public entries & view `/bookmarks` | Denied (`401`) | Allowed | Allowed |
| Run AI Vault Assistant (`/api/ai/analyze`) | Denied (`401`) | Allowed | Allowed |
| Create / update / delete Curated Harness Skills (`/api/curated-skills`) | Denied (`401`) | Denied (`403`) | Allowed |
| Create / update / delete Categories/Topics (`/api/categories`) | Denied (`401`) | Denied (`403`) | Allowed |
| View Admin Telemetry (`/api/admin/stats`) & toggle user active status (`/api/admin/users/:id/status`) | Denied (`401`) | Denied (`403`) | Allowed (self-deactivation blocked `400`) |

### 3. Core Use Cases

#### UC-01: User Registration, Email-or-Username Login, Logout & Session Restore
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Guest submits registration form (`username`, `email`, `password`). Frontend validates fields; backend validates with Zod, checks uniqueness (`409` on duplicate email/username), hashes password with `bcryptjs` (cost 12 in production), persists user with `USER` role, and returns `{ token, user }`.
  2. Existing user submits login entering either their **email or username** in the single `Email or Username` box plus `password`. Backend looks up by case-insensitive `email` or `username` (`findUserRowByEmailOrUsername`), performs constant-time bcrypt verification (with dummy hash on missing user to prevent timing enumeration), enforces `is_active` (`403 ACCOUNT_DEACTIVATED`), and returns an HS256-signed JWT + sanitized user object (`Cache-Control: no-store`).
  3. Frontend persists token in `localStorage` and hydrates `AuthContext` via `GET /api/auth/me`.
  4. Logout clears local token and calls `POST /api/auth/logout`.

#### UC-02: Explore Public Vault (List, Search, Filter, Sort, Pagination & Quick Preview)
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Visitor opens Explore (`/`); frontend calls `GET /api/entries?page=1&pageSize=12&sortBy=newest`.
  2. Visitor searches by keyword (`q`, debounced 300ms) across title, description, content, tags, and **author username** (case-insensitive `ILIKE` — searching `dabber` returns that author's posts).
  3. Visitor filters by `type` (`SNIPPET` | `PROMPT` | `SKILL`), `category` (slug), `language`, or `tag`.
  4. Visitor sorts by `newest`, `popular` (bookmark count), or `title`, with URL query params synchronized.
  5. Clicking **Preview** on any `EntryPreviewCard` opens a **Quick Preview** modal displaying formatted YAML frontmatter, highlighted `{{variables}}`, line/token telemetry, copy button, and direct link to `/entries/:id`.

#### UC-03: Entry Detail, Structured Previewer & Interactive Prompt Playground
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Selecting any card navigates to `/entries/:id` and fetches `GET /api/entries/:id`.
  2. `EntryContentPreview` extracts YAML frontmatter (`--- ... ---`) into a structured **SKILL.md Frontmatter Manifest** card, highlights `{{variable}}` tokens, displays line count and estimated token count (`~N tokens`), and toggles between **Formatted Preview** and line-numbered **Raw Source**.
  3. One-click **Copy Content** / **Copy SKILL.md** and **Download SKILL.md** trigger clipboard/file download with toast confirmation.
  4. For `PROMPT` entries (and `SKILL` entries containing `{{variables}}`), the **Prompt Playground** parses placeholders into live input fields for real-time interpolation and copying.

#### UC-04: Create Snippet, AI Prompt, or `SKILL.md` Workflow
- **Actors**: User, Admin
- **Flow**:
  1. Authenticated user navigates to `/new` (`New Entry`).
  2. Completes `title`, `entryType` (`SNIPPET`, `PROMPT`, or `SKILL`), `language` (choose from the predefined list **or** `Custom language...` with a free-text value, 1–40 chars, lowercased), `categoryId`, `visibility` (`PUBLIC` or `PRIVATE`), optional `description`, `content`, and up to 8 `tags`.
  3. When `entryType === 'SKILL'`, an **Insert SKILL.md Template** button pre-fills valid YAML frontmatter and workflow sections.
  4. Submits `POST /api/entries`; backend validates payload, upserts normalized tags inside a transaction, creates entry with `authorId = req.user.id`, and redirects to `/entries/:id`.

#### UC-05: Update Own Entry
- **Actors**: Author (`USER`), Admin (`ADMIN`)
- **Flow**:
  1. Owner clicks **Edit** on `/entries/:id` → opens `/entries/:id/edit` pre-populated from API.
  2. Submits `PATCH /api/entries/:id`; backend verifies `entry.authorId === req.user.id || req.user.role === 'ADMIN'` (`403` otherwise), updates fields & tags, and returns updated record.

#### UC-06: Delete Entry
- **Actors**: Author (`USER`), Admin (`ADMIN`)
- **Flow**:
  1. Owner or Admin clicks **Delete** and confirms in modal dialog.
  2. Sends `DELETE /api/entries/:id`; backend enforces ownership/admin RBAC, cascades `entry_tags` & `bookmarks`, and returns `204`.

#### UC-07: Personal Vault (`My Vault`)
- **Actors**: User, Admin
- **Flow**:
  1. Authenticated user visits `/vault`; frontend fetches `GET /api/entries/mine` showing both `PUBLIC` and `PRIVATE` entries authored by the user, filterable by visibility and type.

#### UC-08: Bookmarks
- **Actors**: User, Admin
- **Flow**:
  1. Clicking the bookmark toggle calls `POST /api/entries/:id/bookmark` or `DELETE /api/entries/:id/bookmark` with optimistic UI update and rollback on error.
  2. Visiting `/bookmarks` calls `GET /api/bookmarks` to list saved public entries with type filter pills (`ALL`, `SNIPPET`, `PROMPT`, `SKILL`) and immediate removal upon unbookmarking.

#### UC-09: Admin Console (Telemetry, Curated Skills, Taxonomy Topics & Account Moderation)
- **Actors**: Admin (`ADMIN`)
- **Flow**:
  1. Admin accesses `/admin` (non-admins blocked with `403 — Access Restricted`; API returns `403` and logs `RBAC_ACCESS_DENIED`).
  2. **Platform Telemetry** displays live totals from `GET /api/admin/stats` (total entries, `SKILL.md` entries, curated skills, active/total users, topics, bookmarks).
  3. **Curated Harness Skills** form creates, features/unfeatures, and deletes curated skill records (`POST/PATCH/DELETE /api/curated-skills`).
  4. **Vault Taxonomy Topics** manages categories (`POST/DELETE /api/categories`).
  5. **Workspace Accounts** lists users (`GET /api/admin/users`, omitting `password_hash`) and toggles active status (`PATCH /api/admin/users/:id/status`), blocking self-deactivation (`400 SELF_DEACTIVATION_FORBIDDEN`) and logging `ADMIN_USER_STATUS_CHANGED`.

#### UC-10: AI Vault Assistant (`/api/ai/analyze`)
- **Actors**: User, Admin
- **Flow**:
  1. In Entry Editor or Detail view, user clicks **Explain**, **Improve**, or **Suggest Tags**.
  2. Backend `POST /api/ai/analyze` (rate-limited via `createAiRateLimiter`) wraps untrusted content in `<untrusted_content>` tags and routes to **OpenRouter free-only models** (`openrouter/free` / `*:free` enforced by `isFreeOpenRouterModel`) when `OPENROUTER_API_KEY` is configured, falling back to Google Gemini (if `GEMINI_API_KEY` is set) or the deterministic offline heuristic analyzer so the feature always succeeds cleanly.

#### UC-11: Curated AI Harness Skills Directory (`/skills`) & Detail Page (`/skills/:slug`)
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Visitor opens `/skills`, searches by keyword or filters by target harness (`Claude Code`, `MCP / Browser`, `Universal SKILL.md`, etc.), copies CLI install commands or `SKILL.md` starters, and follows verified Repository/Docs links.
  2. Clicking any skill title or **View Skill Detail** opens `/skills/:slug`, fetching `GET /api/curated-skills/:slugOrId`, rendering full harness/category/featured badges, CLI install command copy, **Copy SKILL.md**, **Download SKILL.md**, `EntryContentPreview`, and `PromptPlayground` when `{{variables}}` are present.

#### UC-12: Entry Comments
- **Actors**: Guest, User, Admin
- **Flow**:
  1. The entry detail page (`/entries/:id`) mounts `EntryComments`, which fetches `GET /api/entries/:id/comments`. Guests and users read comments on `PUBLIC` entries; `PRIVATE` entries return `403` unless the viewer is the author or an admin.
  2. Authenticated users type into the `Add a comment` textarea (client disables submit while blank) and submit `POST /api/entries/:id/comments` with `{ content }`. The backend trims content, enforces 1–2000 chars (`422` when blank/too long), persists the comment with `authorId = req.user.id`, and returns `201 { comment }`.
  3. The new comment is appended optimistically to the list; loading, empty ("No comments yet."), and error states are rendered accessibly. Unauthenticated visitors see a **Sign in** link instead of the form.

### 4. Input Validation Rules (Frontend & Backend Parity)

| Field | Constraints | Error Code / Status |
|---|---|---|
| `login.email` | Required, valid email (`<= 255` chars) OR valid username (`3–30` chars `[a-z0-9_-]`), trimmed & lowercased | `422 VALIDATION_ERROR` |
| `register.username` | Required, 3–30 chars, alphanumeric + `_` / `-` | `422` / `409 USERNAME_TAKEN` |
| `register.email` | Required, valid email format, lowercase normalized, max 255 chars | `422` / `409 EMAIL_TAKEN` |
| `password` | Register: 8–72 chars, >= 1 letter & >= 1 number; Login: non-empty | `422 VALIDATION_ERROR` |
| `entry.title` | Required, 3–120 chars, trimmed | `422 VALIDATION_ERROR` |
| `entry.entryType` | Enum: `'SNIPPET' \| 'PROMPT' \| 'SKILL'` | `422 VALIDATION_ERROR` |
| `entry.language` | Required, 1–40 chars (e.g. `typescript`, `python`, `sql`, `markdown`); entry form also allows a custom free-text value via the `Custom language...` option | `422 VALIDATION_ERROR` |
| `comment.content` | Required, 1–2000 chars after trim; blank/whitespace-only rejected | `422 VALIDATION_ERROR` |
| `entry.visibility` | Enum: `'PUBLIC' \| 'PRIVATE'` | `422 VALIDATION_ERROR` |
| `entry.content` | Required, 10–20,000 chars | `422 VALIDATION_ERROR` |
| `entry.description` | Optional, max 500 chars | `422 VALIDATION_ERROR` |
| `entry.tags` | Optional array, max 8 items, each 1–24 chars lowercase slug | `422 VALIDATION_ERROR` |
| `category.name` | Required, 2–50 chars, unique slug | `422` / `409 CATEGORY_EXISTS` |
| `curatedSkill.repoUrl` / `docsUrl` | Valid public HTTP/HTTPS URL (`<= 500` chars); blocks `javascript:`, credentials, loopback, private RFC1918 & `169.254.169.254` metadata IPs | `422 VALIDATION_ERROR` |

### 5. UI State Matrix

Every interactive screen implements explicit, accessible (`role="status"` / `role="alert"`) states in both Dark and Light studio themes:

| Screen | Loading State | Empty State | Error State | Success State |
|---|---|---|---|---|
| **Explore (`/`)** | 6-card responsive skeleton grid | "No entries match your filters" + **Reset Filters** button | Inline alert banner with **Retry** button | Hero specimen + grid of cards + Quick Preview modal + pagination |
| **Entry Detail (`/entries/:id`)** | Header + content skeleton | `404` card with **Back to Explore** link | Permission denied (`403`) or network error + Retry | `EntryContentPreview` (YAML manifest / Raw toggle), Copy/Download, `PromptPlayground`, `AiAssistantPanel`, `EntryComments` (list + form / sign-in CTA) |
| **Curated Skills (`/skills`)** | 4-card skeleton | "No curated skills match your filter" + **Reset Filters** | Error banner + Retry | Filterable skill cards with CLI install copy, `SKILL.md` preview, links to `/skills/:slug` & external repos |
| **Skill Detail (`/skills/:slug`)** | Detail skeleton | `404` card with **Browse Curated Skills** link | Error banner + Retry | Harness/category badges, CLI install copy, Copy/Download `SKILL.md`, `EntryContentPreview` |
| **My Vault (`/vault`)** | Card skeleton | "Your vault is empty" + **Create First Entry** CTA | Error banner + Retry | Filterable list with Edit/Delete modal & visibility badges |
| **Bookmarks (`/bookmarks`)** | Card skeleton | "No bookmarked entries yet" + **Browse Explore** CTA | Error banner + Retry | Type-filtered saved entries grid with instant unbookmark removal |
| **Entry Form (`/new`, `/edit`)** | Disabled submit spinner | `—` | Field-level inline validation + API error banner | Redirect to detail + success toast; `Insert SKILL.md Template` helper |
| **Admin (`/admin`)** | Stats + list skeleton | "No curated skills published yet" | `403 — Access Restricted` guard or error banner | Platform Telemetry, Curated Skills CRUD, Vault Taxonomy Topics, Workspace Accounts moderation |

---

<!-- SOURCE: CAPABILITY_MAP.md -->

# Capability Map

## Capability Map: Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault

### Module Overview

Prompt Hub is decomposed into eight bounded capabilities with strict one-way dependencies. Each module maps directly to feature branches and team ownership across the 3-developer workflow.

| Module id | Responsibility | Owner | Depends on |
|---|---|---|---|
| `foundation-db` | Monorepo npm workspaces, Express/TS + Cloudflare Workers (`worker.ts`, `wrangler.toml`) scaffold, schema & migrations (`001`–`003` + `migrations.embedded.ts`), `d1.ts`/`pg`/`pglite.ts` adapters, seed script, global error & Zod validation middlewares | `DABnoREGRET` (Dab) | `—` |
| `auth-rbac` | User registration, email-or-username single-box login, logout, `/api/auth/me`, `/api/auth/refresh`, `/api/auth/password`, `bcryptjs` (12 rounds Node) / Web Crypto PBKDF2-SHA256 (Workers) + timing equalization, HS256-pinned JWT issuance/verification, `USER`/`ADMIN` RBAC middleware | `SonPham15` (Son) | `foundation-db` |
| `taxonomy-curated-skills` | Categories, tags, and Curated AI Harness Skills (`/api/curated-skills` & `/api/curated-skills/:slugOrId`) with Admin-only write protection, slug normalization, and SSRF URL validation | `SonPham15` (Son) | `auth-rbac` |
| `vault-entries` | Core `SNIPPET`, `PROMPT`, and `SKILL` (`SKILL.md`) CRUD (`POST/GET/PATCH/DELETE /api/entries`), `PUBLIC`/`PRIVATE` visibility rules, author/admin ownership checks, search/filter/sort/pagination (incl. author-username search), bookmarks API, entry comments (`GET/POST /api/entries/:id/comments`) | `DABnoREGRET` (Dab) | `auth-rbac`, `taxonomy-curated-skills` |
| `frontend-shell-theme` | React 19 + Vite + Tailwind + React Router shell, Dark/Light studio theme system (`ThemeContext`), `AuthContext`, Login/Register flows, protected route guards, Loading/Empty/Error/Toast primitives | `phanh1475` (Phan) | `auth-rbac` |
| `discovery-preview-skills-ui` | Public Explore feed with debounced search/filters/sort/URL sync, `EntryContentPreview` (YAML frontmatter manifest, token telemetry, `Formatted Preview` / `Raw Source`), Quick Preview modal, `/skills` & `/skills/:slug` pages, `/bookmarks` | `phanh1475` (Phan) + `DABnoREGRET` (Dab) | `vault-entries`, `frontend-shell-theme` |
| `editor-playground-ai` | Entry Detail & Create/Edit Form (`Insert SKILL.md Template`, custom language option), interactive `{{variable}}` Prompt Playground, My Vault, and AI Vault Assistant (`AiAssistantPanel` with fixed bottom-right launcher and `/api/ai/analyze` via OpenRouter free-only models, Gemini fallback, and heuristic analyzer) | `DABnoREGRET` (Dab) | `vault-entries`, `frontend-shell-theme` |
| `admin-security-ops` | Admin telemetry & moderation API (`/api/admin/*`) and `/admin` console, OWASP Top 10 hardening (`helmet` CSP, timer-free scoped rate limiters, SSRF guards, redacted audit logger), Docker Compose stack, GitHub Actions CI/Pages/Workers/Release workflows, presentation deck | `SonPham15` (Son) + `DABnoREGRET` (Dab) + `phanh1475` (Phan) | `vault-entries`, `discovery-preview-skills-ui`, `editor-playground-ai` |

### Build Order & Dependency Graph

```text
Build order: foundation-db → auth-rbac → taxonomy-curated-skills, frontend-shell-theme → vault-entries → discovery-preview-skills-ui, editor-playground-ai → admin-security-ops
```

```mermaid
flowchart LR
  foundation["foundation-db (Dab)"] --> auth["auth-rbac (Son)"]
  auth --> taxonomy["taxonomy-curated-skills (Son)"]
  auth --> shell["frontend-shell-theme (Phan)"]
  taxonomy --> entries["vault-entries (Dab)"]
  entries --> discovery["discovery-preview-skills-ui (Phan / Dab)"]
  shell --> discovery
  entries --> editor["editor-playground-ai (Dab)"]
  shell --> editor
  discovery --> ops["admin-security-ops (Team)"]
  editor --> ops
```

### Module Spec & Documentation Index

- Master V1 Specification: [SPEC.md](./SPEC.md)
- Functional Specification & Use Cases: [FUNCTIONAL_SPECIFICATION.md](./FUNCTIONAL_SPECIFICATION.md)
- Implementation & Deployment Guide (Docker + Cloud): [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
- Database Schema & ERD: [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md)
- OWASP Top 10 Security Matrix: [docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md)
- Architecture Decisions: [docs/decisions/](./docs/decisions/)
- Release History: [CHANGELOG.md](./CHANGELOG.md)

---

<!-- SOURCE: IMPLEMENTATION_GUIDE.md -->

# Implementation & Deployment Guide

## Implementation & Deployment Guide — Prompt Hub

Reference spec: [SPEC.md](./SPEC.md) | Database schema: [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Security: [docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md) | Changelog: [CHANGELOG.md](./CHANGELOG.md)

### 1. System Architecture

Prompt Hub supports both **cloud deployment** (GitHub Pages + Cloudflare Workers + Cloudflare D1 / Hyperdrive, or optional Render) and **self-hosted Docker deployment** (`docker-compose.yml` with Nginx + Node 22 API + PostgreSQL 16).

```mermaid
flowchart LR
  User["Developer Browser"] -->|HTTPS Static Assets| Pages["GitHub Pages / Nginx Container (client/)"]
  Pages -->|HTTPS REST + Bearer JWT| API["Cloudflare Workers / Node Container (server/ Express API)"]
  API -->|SQL via D1 / Hyperdrive / pg| PG["Cloudflare D1 (prompthub-db) / PostgreSQL 16"]
  API -.->|Free Models Only| OpenRouter["OpenRouter API (openrouter/free & *:free)"]
```

#### Live Endpoints
- **GitHub Pages Frontend:** `https://dabnoregret.github.io/prompt-hub/`
- **Cloudflare Workers Backend API:** `https://prompthub-api.ketoanport2.workers.dev/api`

#### Cross-Origin Authentication Design
Because GitHub Pages (`https://<owner>.github.io`) and Cloudflare Workers (`https://<worker>.<subdomain>.workers.dev`) reside on different sites, third-party cookies are blocked by modern browsers. Prompt Hub uses stateless HS256-pinned `Authorization: Bearer <jwt>` headers with explicit CORS origin whitelisting (`CORS_ORIGIN`) and `Cache-Control: no-store` on auth/admin responses — see [ADR-003](./docs/decisions/ADR-003-jwt-auth-and-rbac.md) and [ADR-006](./docs/decisions/ADR-006-cloudflare-workers-and-d1-backend.md).

### 2. Backend Layered Structure (`server/src/`)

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

### 3. Frontend Architecture (`client/src/`)

1. **`api/`**: Centralized `fetch` wrapper (`client.ts`) injecting `VITE_API_BASE_URL` and the JWT token, normalizing API errors into typed exceptions, and exposing domain modules (`auth.api.ts`, `entries.api.ts`, `curatedSkills.api.ts`, `admin.api.ts`, `ai.api.ts`).
2. **`context/`**: `AuthContext.tsx` (session hydration via `/api/auth/me`), `ThemeContext.tsx` (Dark/Light studio theme persistence), and `ToastContext.tsx`.
3. **`pages/` & `components/`**:
   - `ExploreShellPage`, `EntryDetailPage`, `EntryFormPage`, `MyVaultPage`, `BookmarksPage`, `CuratedSkillsPage`, `CuratedSkillDetailPage`, `AdminCuratedSkillsPage`, `LoginPage` (Email or Username single box), `RegisterPage`.
   - `EntryContentPreview`: YAML frontmatter manifest card, highlighted `{{variable}}` badges, token/line telemetry, and `Formatted Preview` / `Raw Source` modes.
   - `EntryPreviewCard`: Quick Preview modal dialog, frontmatter `name:` chip, copy action, and optimistic bookmarking.
   - Uses `HashRouter` so deep links (e.g., `/#/entries/12`, `/#/skills/anthropic-official-agent-skills`) never 404 on GitHub Pages.

### 4. Docker Deployment Guide (`docker-compose.yml`)

Prompt Hub ships with production multi-stage Dockerfiles:
- **Backend API (`Dockerfile`)**: Multi-stage `node:22-alpine` build running as non-root `node` user on port `4000` with `HEALTHCHECK` against `/api/health`.
- **Frontend Web (`client/Dockerfile` + `client/nginx.conf`)**: Multi-stage `node:22-alpine` Vite build served by `nginx:1.27-alpine` on port `80` with CSP, `Permissions-Policy`, `X-Frame-Options: DENY`, and reverse proxy `/api/` -> `http://api:4000/api/`.
- **Database (`db` service)**: `postgres:16-alpine` with health check and persistent named volume `prompthub_pgdata`.

#### Running with Docker Compose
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

### 5. Cloud Deployment Guide: GitHub Pages + Cloudflare Workers (or Render)

#### A. Backend on Cloudflare Workers + D1 (`prompthub-db`)
1. Provision D1 (`npx wrangler d1 create prompthub-db`) and bind `DB` in [`server/wrangler.toml`](./server/wrangler.toml) (or switch to PostgreSQL via `[[hyperdrive]]`).
2. Set Worker secrets in Cloudflare (`npx wrangler secret put <NAME>` inside `server/`):
   - `JWT_SECRET` (random 32+ char secret; validated by `assertProductionSecrets`)
   - `OPENROUTER_API_KEY` (optional; enables live OpenRouter free-only models)
   - `GEMINI_API_KEY` (optional secondary fallback)
3. Deploy with `npm run deploy:worker` (or configure `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` GitHub Actions secrets for `.github/workflows/deploy-worker.yml`). Live URL: `https://prompthub-api.ketoanport2.workers.dev/api`.
4. Ensure GitHub Repository Variable `VITE_API_BASE_URL` is set to `https://prompthub-api.ketoanport2.workers.dev/api` and `CORS_ORIGIN` in `server/wrangler.toml` matches `https://dabnoregret.github.io`.

#### B. Alternative: Backend & Database on Render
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

#### C. Frontend on GitHub Pages
1. `client/vite.config.ts` sets `base: process.env.VITE_BASE_PATH || '/'` (`'/prompt-hub/'` in GitHub Actions).
2. In GitHub Repository **Settings → Secrets and variables → Actions → Variables**, configure:
   - `VITE_API_BASE_URL` = `https://prompthub-api.ketoanport2.workers.dev/api`
3. In **Settings → Pages**, set **Source** to **GitHub Actions**.
4. Pushing to `dev` or `main` triggers `.github/workflows/deploy-pages.yml`, publishing live to `https://dabnoregret.github.io/prompt-hub/`.
5. Pushing to `main` (including merges from `dev`) triggers `.github/workflows/release.yml`: it reads the newest `## [x.y.z]` section at the top of `CHANGELOG.md`, and if `vx.y.z` has no GitHub Release yet, creates one titled `Prompt Hub vx.y.z` with all CHANGELOG sections newer than the previous release tag plus a `compare` link. Bump `CHANGELOG.md` (and the three `package.json` versions) in the same PR to cut a release.

---

<!-- SOURCE: CHANGELOG.md -->

# Changelog

## Changelog

All notable changes to **Prompt Hub** are documented in this file.

### [1.1.2] - 2026-12-15
#### Added
- **Cloudflare Workers + D1 Backend Runtime (`server/src/worker.ts`, `server/wrangler.toml`, `server/src/db/d1.ts`)**: Ported the Express REST API to Cloudflare Workers using `nodejs_compat` and `httpServerHandler` (`cloudflare:node`), backed by Cloudflare D1 (`prompthub-db`, deployed at `https://prompthub-api.ketoanport2.workers.dev`) with optional Hyperdrive/PostgreSQL support (`server/src/workerRuntime.ts`, `runWithRequestDb` via `AsyncLocalStorage`) and automatic cold-start migration/seeding.
- **Worker-Safe Database, Migrations & Crypto Isolation**: Split PGlite out of `server/src/db/client.ts` into `server/src/db/pglite.ts` and added `server/src/db/pglite.worker-stub.ts` plus `server/src/utils/iconv-lite.worker-stub.ts` aliased in `wrangler.toml`. Added `EMBEDDED_MIGRATIONS` and `D1_EMBEDDED_MIGRATIONS` in `server/src/db/migrations.embedded.ts`, guarded `import.meta.url` when bundled, and added native Web Crypto PBKDF2-SHA256 hashing (`server/src/utils/password.ts`, `server/src/services/auth.service.ts`) in Worker runtime so auth/seeding stay well within Worker CPU limits.
- **Cloudflare Deploy Workflow & Docs**: Added `.github/workflows/deploy-worker.yml`, `dev:worker` / `deploy:worker` npm scripts, and Cloudflare Workers + D1 deployment documentation in `IMPLEMENTATION_GUIDE.md` and `README.md`; updated GitHub Actions `VITE_API_BASE_URL` to `https://prompthub-api.ketoanport2.workers.dev/api`.

#### Fixed
- **Comments Endpoint on Deployed Backend (`GET/POST /api/entries/:id/comments`)**: Migrated backend hosting from the stale Render `dev` service (which lacked PR `#29` routes and returned `Route GET /api/entries/18/comments not found` and `Route POST /api/entries/8/comments not found`) to Cloudflare Workers + D1 running current `main` routes and the `003_comments` migration.
- **Serverless Env & Rate Limiter Compatibility**: Converted `server/src/config/env.ts` to resolve Cloudflare Worker bindings dynamically via `setWorkerEnv`, and replaced `express-rate-limit`'s default `setInterval`-based `MemoryStore` with `TimerFreeMemoryStore` plus `cf-connecting-ip` key extraction in `server/src/middlewares/rateLimiter.ts`.

#### Testing
- Added `server/tests/worker.test.ts` verifying `EMBEDDED_MIGRATIONS` parity with `migrations/*.sql`, `wrangler.toml` `nodejs_compat`/D1/alias configuration, D1 SQL translation and boolean parameter normalization, Worker PBKDF2-SHA256 verification, Hyperdrive connection resolution, and end-to-end Worker middleware execution including `GET /api/entries/18/comments` and `POST/GET /api/entries/8/comments`.
- Verified **29 test files / 107 tests** passing (client 13 files / 42 tests, server 16 files / 65 tests), TypeScript typechecks, and production builds.

### [1.1.1] - 2026-12-15
#### Fixed
- **AI Dock Button Positioning & Hover Behavior**: Updated `AiAssistantPanel` (`client/src/components/entries/AiAssistantPanel.tsx`) so the floating `AI Panel` launcher button always remains anchored at the bottom-right corner (`fixed bottom-4 right-4 rounded-md px-3.5 py-2.5`) regardless of the active drawer dock setting (`left`, `right`, or `bottom`), instead of relocating to left/right vertical midpoints. Removed `btn-tactile` and `hover:border-[var(--p-accent)]` from the floating launcher button to eliminate all hover transform/border effects, and updated its accessible label to `Dockable AI Assistant launcher`.
- **Entry Comments Endpoint Verification (`POST /api/entries/:id/comments`)**: Verified `GET /api/entries/:id/comments` and `POST /api/entries/:id/comments` route registration in `server/src/routes/entries.routes.ts` and seeded entry behavior (e.g., `/api/entries/8/comments`). Confirmed `Route POST /api/entries/8/comments not found` occurs only on deployments still running pre-`PR #29` `dev` builds; redeploying from `main` resolves the 404 in production.

#### Changed
- **Release & Deployment Flow Consolidation (post-`1.1.0`)**: Retired the `prod` branch and consolidated CI/CD and Render auto-deploy on `main` (`render.yaml`, `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`), added `.github/workflows/release.yml` to generate GitHub Releases from `CHANGELOG.md`, and bumped workspace package versions (`package.json`, `client/package.json`, `server/package.json`) to `1.1.1`.
- **Documentation & Presentation Refresh**: Updated `README.md`, `IMPLEMENTATION_GUIDE.md`, `docs/PROMPT_HUB_FULL_DOCUMENTATION.md`, `docs/PRESENTATION_NOTES.md`, and rebuilt `docs/PromptHub-Presentation.pptx`.

#### Testing
- Added floating bottom-right position and no-hover-class assertions across `right`/`left`/`bottom` dock transitions in `client/tests/ai-assistant.test.tsx`.
- Added explicit `GET` and `POST /api/entries/8/comments` integration test coverage against seeded entry `#8` in `server/tests/comments.test.ts`.
- Verified **28 test files / 101 tests** passing (client 13 files / 42 tests, server 15 files / 59 tests), TypeScript typechecks, and production builds.

### [1.1.0] - 2026-12-08
#### Added
- **Entry Comment Section (`PR #29`)**: New `comments` table (migration `003_comments.sql`) with `GET/POST /api/entries/:id/comments`. Listing is public but respects entry visibility (`403` on private entries for non-viewers); creating requires authentication and trims content to 1–2000 characters (`422` on blank). Frontend `EntryComments` component mounted on the entry detail page with loading/empty/error states, authenticated comment form, and sign-in CTA for guests.
- **Search by Author Username (`PR #29`)**: `GET /api/entries?q=` now also matches `users.username` case-insensitively (`ILIKE`) alongside title, description, content, and tags — typing an author's username in Explore returns that author's posts. Pagination count query joins `users` accordingly.
- **Custom Language in Entry Form (`PR #29`)**: The `Language` select on `/new` and `/entries/:id/edit` gains a `Custom language...` option that reveals a free-text input (max 40 characters, lowercased by existing Zod schemas on both client and server), so authors are no longer restricted to the predefined language list.
#### Testing
- Added `server/tests/comments.test.ts`, `server/tests/entry-search-author.test.ts`, `server/tests/entry-custom-language.test.ts`, `client/tests/entry-comments.test.tsx`, `client/tests/entry-custom-language.test.tsx`. Suite now totals **28 test files / 100 tests** (server 15/58, client 13/42).

### [1.0.1] - 2026-11-29

#### Added
- **Email or Username Login (`PR #18`)**: Single `Email or Username` login input box supporting case-insensitive authentication by either email or username (`findUserRowByEmailOrUsername`, updated Zod validation on client and server).
- **OWASP Top 10 & LLM Top 10 Security Hardening (`PR #19`)**: Strict `helmet` CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store` on `/api/auth/*` and `/api/admin/*`, Nginx CSP & `Permissions-Policy`, HS256 JWT pinning, production 12-round bcrypt + constant-time login timing equalization, fail-fast `assertProductionSecrets`, scoped `/api` & `/api/ai` rate limiters, SSRF URL guards (`isSafePublicHttpUrl`, `assertAllowedOutboundUrl`), `<untrusted_content>` prompt-injection isolation, redacted security audit logger (`logSecurityEvent`), automated test suite (`server/tests/owasp-top10.test.ts`), and compliance matrix (`docs/OWASP_TOP_10.md`).
- **OpenRouter Free-Only AI Integration (`PR #20`, `PR #21`)**: Integrated OpenRouter (`openrouter/free` and `*:free` models strictly enforced via `isFreeOpenRouterModel` / `resolveFreeOpenRouterModel`) as the primary AI Vault Assistant provider with resilient JSON fence extraction, null-field tolerance, automatic free-router retries, Gemini fallback, deterministic heuristic fallback, and `OpenRouter Free AI` UI attribution.
- **Architecture & Documentation Sync (`PR #22`)**: Updated `SPEC.md`, `FUNCTIONAL_SPECIFICATION.md`, `CAPABILITY_MAP.md`, `docs/DATABASE_SCHEMA.md` (7-table ERD with `curated_skills`), `IMPLEMENTATION_GUIDE.md`, `README.md`, `docs/PRESENTATION_NOTES.md`, and added `ADR-005`.

### [1.0.0] - 2026-11-29

#### Added
- **Core Vault (`SNIPPET`, `PROMPT`, `SKILL`)**: Full CRUD REST API (`/api/entries`) and React SPA supporting reusable code snippets, parameterized `{{variable}}` AI prompts, and copy-paste `SKILL.md` blueprints with `PUBLIC`/`PRIVATE` visibility.
- **Structured Prompt & `SKILL.md` Previewer**: Dedicated `EntryContentPreview` component with YAML frontmatter manifest cards, highlighted `{{variable}}` tokens, line/character/token telemetry, `Formatted Preview` vs line-numbered `Raw Source` modes, and Explore card `Quick Preview` modal.
- **Curated AI Harness Skills Directory (`/skills` & `/skills/:slug`)**: Public directory and dedicated detail pages (`GET /api/curated-skills/:slugOrId`) featuring verified AI harness repositories, CLI install commands, one-click `Copy SKILL.md` / `Download SKILL.md`, and Admin CRUD management.
- **Interactive Prompt Playground & AI Vault Assistant**: Live `{{variable}}` interpolation for prompts and parameterized skills plus `/api/ai/analyze` (`explain`, `improve`, `suggest-tags`) with Gemini API integration and deterministic offline fallback.
- **Authentication, RBAC & Admin Console (`/admin`)**: `bcryptjs` password hashing, stateless Bearer JWT auth, `helmet` security headers, `express-rate-limit` on auth routes, Platform Telemetry (`GET /api/admin/stats`), Workspace Accounts moderation (`GET /api/admin/users`, `PATCH /api/admin/users/:id/status` with self-deactivation protection), and Vault Taxonomy Topic CRUD.
- **Saved Bookmarks (`/bookmarks`)**: Dedicated bookmarks view with type filtering and instant optimistic unbookmarking.
- **Dual Dark/Light Studio UI**: Creative dark-default (`#0f1f10` + `#c6f19d`) and crisp light studio themes using `Funnel Display`, `Funnel Sans`, and `DM Mono`.
- **Docker & Cloud Deployment**: Multi-stage Node 22 Alpine API `Dockerfile`, multi-stage Nginx `client/Dockerfile` + `client/nginx.conf`, full `docker-compose.yml` (`postgres:16-alpine` + `api` + `web`), Render Blueprint (`render.yaml`), and GitHub Actions CI + GitHub Pages workflows.
- **Presentation Deck & Documentation**: 5-slide presentation deck (`docs/PromptHub-Presentation.pptx`), ADRs, ERD, Functional & Technical Specifications, and Implementation Guide.

---

<!-- SOURCE: Requirement.md -->

# Original Course Requirement

DevSnippet & Prompt Vault (Code & AI Prompt Manager)
A collaborative repository for developers and students to store, share, and categorize reusable code snippets and AI prompts.

## MOCK PROJECT – YÊU CẦU CƠ BẢN

### 1. Mục tiêu
Mỗi nhóm **2–3 thành viên** xây dựng một website nhỏ với **chủ đề tự chọn**, áp dụng đầy đủ kiến thức **ReactJS + Node.js + Database**.

### 2. Yêu cầu chức năng
- Có ít nhất **2 loại người dùng**: Guest/User hoặc User/Admin.
- **Đăng ký, đăng nhập, đăng xuất**; mật khẩu phải được hash, không lưu plain text.
- Có ít nhất **1 nghiệp vụ CRUD chính**: Create / Read / Update / Delete.
- Có **danh sách + trang chi tiết** cho dữ liệu chính.
- Có **Search** và ít nhất **1 Filter hoặc Sort**.
- Có **phân quyền cơ bản**: người dùng không được thực hiện chức năng không có quyền.
- Có **validation** ở cả frontend và backend cho dữ liệu quan trọng.
- Có xử lý và hiển thị trạng thái **loading / empty / error / success** hợp lý.

### 3. Frontend – ReactJS
- Dùng **ReactJS** và chia UI thành các component hợp lý.
- Sử dụng **React Router** để điều hướng trang.
- Sử dụng **state, props, hooks** đúng mục đích.
- Gọi Backend thông qua **REST API**; không hard-code dữ liệu nghiệp vụ trong frontend.
- Giao diện dễ sử dụng và **responsive cơ bản** cho desktop/mobile.

### 4. Backend – Node.js
- Xây dựng **REST API** bằng Node.js (có thể dùng Express.js).
- Tách cấu trúc code hợp lý, ví dụ: **routes / controllers / services / models**.
- API sử dụng HTTP method/status code phù hợp: **GET, POST, PUT/PATCH, DELETE**.
- Có xử lý lỗi tập trung và trả response rõ ràng.
- Thông tin nhạy cảm như DB password, JWT secret phải đặt trong **environment variables (.env)** và không commit lên Git.
- Note: chấp nhận sử dụng những ngôn ngữ khác phía Backend như Java, .net,...

### 5. Database
Có thể dùng **MySQL, PostgreSQL hoặc MongoDB**.

- Có ít nhất **3 bảng/collection chính** ngoài các bảng kỹ thuật nếu cần.
- Với SQL, cần có **Primary Key, Foreign Key** và relationship hợp lý.
- Thiết kế database tránh lưu dữ liệu dư thừa không cần thiết.
- Có dữ liệu mẫu đủ để demo các chức năng chính.

### 6. Git & làm việc nhóm
- Source code quản lý bằng **Git/GitHub**.
- Mỗi thành viên phải có contribution/commit vào repository.
- Không làm toàn bộ trên một branch rồi mới push cuối bài.
- README cần có hướng dẫn **cài đặt, cấu hình .env, chạy frontend/backend và database**.
- Note: Khi đặt tên repo, branch, commit,... không sử dụng bất cứ keyword nào liên quan đến FPT (hãy coi đây là project nhóm độc lập)

### 7. Sản phẩm cần bàn giao
1. Source code trên GitHub.
2. File **README.md** hướng dẫn chạy project.
3. FUNCTIONAL_SPECIFICATION.md => Project làm được gì?
4. IMPLEMENTATION_GUIDE.md => Project được xây dựng với các bước như nào?
5. Database schema/ERD đơn giản.
6. File `.env.example` (không chứa secret thật).
7. Slide ngắn gọn (3-5 slides gồm danh sách thành viên, phân chia công việc, chức năng chính website, các technical sử dụng)
8. Demo các chức năng chính.
9. Mỗi thành viên trình bày phần mình đã thực hiện.

### 8. Tiêu chí hoàn thành tối thiểu
Project được xem là hoàn thành khi:
- Frontend → Backend → Database kết nối và chạy được end-to-end.
- Authentication và CRUD chính hoạt động.
- Có validation, error handling và phân quyền cơ bản.
- Không có lỗi nghiêm trọng làm gián đoạn luồng chính.
- Người khác có thể clone repository và chạy project theo README.

### Điểm cộng: 
1. Có các features sử dụng AI như AI Chatbot, AI Generate Content, Semantic Search,...
2. Có deploy lên môi trường public

> **Lưu ý:** Ưu tiên sản phẩm **nhỏ nhưng hoàn chỉnh** hơn một hệ thống nhiều chức năng nhưng chưa hoàn thiện.

---

<!-- SOURCE: docs/DATABASE_SCHEMA.md -->

# Database Schema & ERD

## Database Schema & ERD — Prompt Hub

Reference spec: [SPEC.md](../SPEC.md) | Migrations: `server/src/db/migrations/001_init.sql`, `002_skills_and_curated_catalog.sql`, `003_comments.sql` (plus SQLite/D1 & PostgreSQL embedded equivalents in `server/src/db/migrations.embedded.ts` for Cloudflare Workers `prompthub-db`).

### Entity-Relationship Diagram

```mermaid
erDiagram
  users ||--o{ entries : authors
  users ||--o{ curated_skills : curates
  categories ||--o{ entries : classifies
  entries ||--o{ entry_tags : has
  tags ||--o{ entry_tags : tags
  users ||--o{ bookmarks : saves
  entries ||--o{ bookmarks : saved_in
  users ||--o{ comments : writes
  entries ||--o{ comments : has

  users {
    serial id PK
    varchar username UK
    varchar email UK
    varchar password_hash
    varchar role "USER | ADMIN"
    boolean is_active
    timestamptz created_at
  }

  categories {
    serial id PK
    varchar name UK
    varchar slug UK
    text description
    timestamptz created_at
  }

  entries {
    serial id PK
    int author_id FK
    int category_id FK
    varchar title
    varchar entry_type "SNIPPET | PROMPT | SKILL"
    varchar language
    text description
    text content
    varchar visibility "PUBLIC | PRIVATE"
    timestamptz created_at
    timestamptz updated_at
  }

  tags {
    serial id PK
    varchar name UK
  }

  entry_tags {
    int entry_id PK,FK
    int tag_id PK,FK
  }

  bookmarks {
    int user_id PK,FK
    int entry_id PK,FK
    timestamptz created_at
  }

  comments {
    serial id PK
    int entry_id FK
    int author_id FK
    text content
    timestamptz created_at
    timestamptz updated_at
  }

  curated_skills {
    serial id PK
    varchar title
    varchar slug UK
    varchar harness
    varchar category
    text description
    varchar repo_url
    varchar docs_url
    varchar install_command
    text skill_md_content
    text tags
    boolean is_featured
    int created_by FK
    timestamptz created_at
    timestamptz updated_at
  }
```

### Table Definitions & Constraints

#### 1. `users`
Stores registered accounts and RBAC roles. Passwords are stored strictly as `bcryptjs` hashes (`password_hash`), never plain text. Login matches either `LOWER(email)` or `LOWER(username)`.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Auto-increment user ID |
| `username` | `VARCHAR(30)` | `NOT NULL UNIQUE` | Public display handle & login identifier |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` | Normalized lowercase email & login identifier |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Bcrypt hash (cost 12 in production) |
| `role` | `VARCHAR(16)` | `NOT NULL DEFAULT 'USER' CHECK (role IN ('USER','ADMIN'))` | RBAC role |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Admin moderation flag |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Registration timestamp |

#### 2. `categories`
Primary taxonomy for grouping snippets, prompts, and `SKILL.md` workflows (`Backend API`, `React & UI`, `SQL & Data`, `AI System Prompts`, `DevOps & CI`, `Testing & QA`, `Agent Skills`).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Category ID |
| `name` | `VARCHAR(50)` | `NOT NULL UNIQUE` | Display name |
| `slug` | `VARCHAR(60)` | `NOT NULL UNIQUE` | URL-safe filter slug |
| `description` | `TEXT` | `DEFAULT ''` | Short summary |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation time |

#### 3. `entries`
Core vault table holding reusable code snippets (`SNIPPET`), parameterized AI prompts (`PROMPT`), and portable `SKILL.md` agent workflows (`SKILL`, added in migration `002_skills_and_curated_catalog.sql`).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Entry ID |
| `author_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Owner user |
| `category_id` | `INTEGER` | `REFERENCES categories(id) ON DELETE SET NULL` | Optional category |
| `title` | `VARCHAR(120)` | `NOT NULL` | Concise title |
| `entry_type` | `VARCHAR(16)` | `NOT NULL CHECK (entry_type IN ('SNIPPET','PROMPT','SKILL'))` | Item classification |
| `language` | `VARCHAR(40)` | `NOT NULL` | Syntax/prompt/markdown format |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Usage notes |
| `content` | `TEXT` | `NOT NULL` | Code body, `{{variable}}` prompt, or YAML + workflow `SKILL.md` |
| `visibility` | `VARCHAR(16)` | `NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC','PRIVATE'))` | Access boundary |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Created timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last updated timestamp |

#### 4. `tags` & 5. `entry_tags`
Normalized M:N tagging model avoiding duplicated tag text.

- `tags`: `id SERIAL PRIMARY KEY`, `name VARCHAR(24) NOT NULL UNIQUE`
- `entry_tags`: `entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE`, `tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE`, `PRIMARY KEY (entry_id, tag_id)`

#### 6. `bookmarks`
Normalized M:N join table tracking saved entries per user. Popularity counts are derived cleanly via `COUNT(bookmarks.entry_id)`.

- `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `PRIMARY KEY (user_id, entry_id)`

#### 7. `comments` (`003_comments.sql`)
User comments on entries. Listing is public for `PUBLIC` entries; `PRIVATE` entries restrict reads/writes to the author and admins at the service layer (no separate ACL column). Deleting an entry or user cascades to their comments.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Comment ID |
| `entry_id` | `INTEGER` | `NOT NULL REFERENCES entries(id) ON DELETE CASCADE` | Parent entry |
| `author_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Comment author |
| `content` | `TEXT` | `NOT NULL` | Trimmed body, 1–2000 chars enforced by Zod |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Posted timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Reserved for future edits |

#### 8. `curated_skills` (`002_skills_and_curated_catalog.sql`)
Admin-curated directory of verified AI coding harness skills, MCP plugins, external repository/docs links, CLI install commands, and starter `SKILL.md` payloads served at `/api/curated-skills` and `/api/curated-skills/:slugOrId`.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Curated skill ID |
| `title` | `VARCHAR(120)` | `NOT NULL` | Display title |
| `slug` | `VARCHAR(140)` | `NOT NULL UNIQUE` | URL slug for `/skills/:slug` |
| `harness` | `VARCHAR(60)` | `NOT NULL` | Target AI harness (e.g., `Claude Code`, `MCP / Browser`, `Universal SKILL.md`) |
| `category` | `VARCHAR(60)` | `NOT NULL` | Directory category |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Concise summary |
| `repo_url` | `VARCHAR(500)` | `NOT NULL` | Verified public HTTP(S) repository URL |
| `docs_url` | `VARCHAR(500)` | `NOT NULL DEFAULT ''` | Optional public documentation URL |
| `install_command` | `VARCHAR(255)` | `NOT NULL DEFAULT ''` | Optional CLI install command |
| `skill_md_content` | `TEXT` | `NOT NULL` | Ready-to-copy `SKILL.md` starter |
| `tags` | `TEXT` | `NOT NULL DEFAULT ''` | Normalized comma-separated tags |
| `is_featured` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Featured ordering toggle |
| `created_by` | `INTEGER` | `REFERENCES users(id) ON DELETE SET NULL` | Publishing admin user |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Created timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last updated timestamp |

### Index Strategy

- `idx_entries_visibility_created` on `entries(visibility, created_at DESC)` — accelerates public Explore feed pagination.
- `idx_entries_author` on `entries(author_id, updated_at DESC)` — accelerates `My Vault` queries.
- `idx_entries_category` on `entries(category_id)` and `idx_entries_type` on `entries(entry_type)` — accelerates filtered discovery.
- `idx_entry_tags_tag` on `entry_tags(tag_id)` — accelerates tag-filtered lookups.
- `idx_bookmarks_entry` on `bookmarks(entry_id)` — accelerates bookmark count aggregations for `sortBy=popular`.
- `idx_comments_entry_created` on `comments(entry_id, created_at DESC)` — accelerates per-entry comment listing.
- `idx_comments_author` on `comments(author_id)` — accelerates per-user comment lookups.
- `idx_curated_skills_harness` on `curated_skills(harness)` and `idx_curated_skills_featured` on `curated_skills(is_featured DESC, id ASC)` — accelerates `/skills` directory queries.

### Seed Data Inventory (`server/src/db/seed.ts`)

The idempotent `seed.ts` script populates realistic demo records:
- **4 Users**: 1 `ADMIN` (`admin` / `admin@prompthub.dev`), 3 `USER` accounts (`dabber` / `dab@prompthub.dev`, `sonpham` / `son@prompthub.dev`, `phananh` / `phan@prompthub.dev`).
- **7 Categories**: `Backend API`, `React & UI`, `SQL & Data`, `AI System Prompts`, `DevOps & CI`, `Testing & QA`, `Agent Skills`.
- **14 Tags**: `typescript`, `express`, `react`, `postgres`, `tailwind`, `zod`, `code-review`, `sql-tuning`, `docker`, `testing`, `refactoring`, `api-design`, `skill-md`, `ai-harness`.
- **19 Entries**: `17` `PUBLIC` + `2` `PRIVATE` across `SNIPPET`, `PROMPT`, and `SKILL` (`SKILL.md`) types, plus sample `bookmarks`.
- **6 Curated AI Harness Skills**: Anthropic Official Agent Skills, Superpowers Agentic Dev Workflow, Vercel Labs Agent Skills, Model Context Protocol Reference Servers, Playwright Browser Automation MCP, and Context7 Live Docs MCP.

---

<!-- SOURCE: docs/OWASP_TOP_10.md -->

# OWASP Top 10 Security Matrix

## OWASP Top 10 Security Matrix — Prompt Hub

This document maps Prompt Hub's implemented security controls and automated tests against the **OWASP Top 10 (2021)** and **OWASP Top 10 for LLM Applications (2025)**.

### Compliance Summary

| Category | Status | Concrete Controls in Codebase | Automated Verification |
|---|---|---|---|
| **A01:2021 Broken Access Control** | Enforced | `authenticate`, `optionalAuth`, and `requireRole('ADMIN')` (`server/src/middlewares/auth.ts`); entry ownership checks (`authorId === req.user.id \|\| role === 'ADMIN'`); `PRIVATE` visibility filtering; `SELF_DEACTIVATION_FORBIDDEN` guard (`server/src/services/admin.service.ts`); explicit CORS origin allowlist (`server/src/app.ts`); `Cache-Control: no-store` on `/api/auth/*` and `/api/admin/*`. | `server/tests/auth.test.ts`, `server/tests/entries.test.ts`, `server/tests/admin.test.ts`, `server/tests/owasp-top10.test.ts` |
| **A02:2021 Cryptographic Failures** | Enforced | `bcryptjs` (`12` rounds in Node production) and Web Crypto PBKDF2-SHA256 (`100,000` iterations in Cloudflare Workers, `server/src/utils/password.ts`); HS256-pinned JWT signing/verification (`server/src/utils/jwt.ts`); fail-fast production secret check `assertProductionSecrets` (`server/src/config/env.ts`, `server/src/index.ts`, `server/src/workerRuntime.ts`); `password_hash` omitted from all API responses. | `server/tests/jwt-hash.unit.test.ts`, `server/tests/worker.test.ts`, `server/tests/admin.test.ts`, `server/tests/owasp-top10.test.ts` |
| **A03:2021 Injection** | Enforced | 100% parameterized PostgreSQL queries (`$1, $2` bindings); strict Zod boundary validation on `req.body` and `req.query` (`server/src/validators/*.ts`); React JSX auto-escaping (zero `dangerouslySetInnerHTML`, `eval`, or `innerHTML`); `<untrusted_content>` prompt-injection delimiter isolation in `server/src/services/ai.service.ts` (LLM01). | `server/tests/entries.test.ts`, `server/tests/curated-skills.test.ts`, `server/tests/owasp-top10.test.ts` |
| **A04:2021 Insecure Design** | Enforced | Layered architecture (routes → validators → controllers → services → models); scoped rate limiters for general `/api`, strict `/api/auth/*`, and `/api/ai/analyze` (`server/src/middlewares/rateLimiter.ts`, LLM10); free-only OpenRouter model enforcement (`isFreeOpenRouterModel`); `1mb` JSON payload ceiling (`server/src/app.ts`); bounded `AbortSignal.timeout` on external AI calls. | `server/tests/admin.test.ts`, `server/tests/ai.test.ts`, `server/tests/owasp-top10.test.ts` |
| **A05:2021 Security Misconfiguration** | Enforced | `app.set('trust proxy', 1)` and `app.disable('x-powered-by')`; strict `helmet` CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`; Nginx CSP & `Permissions-Policy` (`client/nginx.conf`); sanitized generic `500` error envelope (`server/src/middlewares/errorHandler.ts`). | `server/tests/owasp-top10.test.ts`, `server/tests/docker-config.test.ts` |
| **A06:2021 Vulnerable & Outdated Components** | Monitored | Committed `package-lock.json`, immutable `npm ci` in CI and Dockerfiles, and `npm audit --omit=dev` triage prior to release (`0` critical production advisories; major-bump advisories on `react-router` / `zod` deferred rather than forced). | `.github/workflows/ci.yml`, `Dockerfile`, `client/Dockerfile` |
| **A07:2021 Identification & Authentication Failures** | Enforced | Strong registration password policy (min 8 chars, letter + number); constant-time dummy bcrypt compare in `loginUser` (`server/src/services/auth.service.ts`) preventing timing-based user enumeration across email/username lookups; `is_active` DB check on every authenticated request; rate-limited `/api/auth/login` & `/api/auth/register`. | `server/tests/auth.test.ts`, `server/tests/owasp-top10.test.ts` |
| **A08:2021 Software & Data Integrity Failures** | Enforced | JWT verification pinned to `algorithms: ['HS256']` (rejecting `alg: none` and algorithm confusion); Zod `geminiOutputSchema` validation on external OpenRouter/Gemini responses before returning to clients (LLM05); deterministic lockfile installs (`npm ci`). | `server/tests/ai.test.ts`, `server/tests/owasp-top10.test.ts` |
| **A09:2021 Security Logging & Monitoring Failures** | Enforced | Correlation header `X-Request-Id` on every response (`server/src/app.ts`); structured `logSecurityEvent` (`server/src/utils/securityLogger.ts`) with automatic redaction (`[REDACTED]`) of passwords, secrets, and tokens for `AUTH_LOGIN_FAILED`, `AUTH_DEACTIVATED_BLOCKED`, `RBAC_ACCESS_DENIED`, `ADMIN_USER_STATUS_CHANGED`, and `RATE_LIMIT_EXCEEDED`. | `server/tests/owasp-top10.test.ts` |
| **A10:2021 Server-Side Request Forgery (SSRF)** | Enforced | `isSafePublicHttpUrl` (`server/src/utils/urlSecurity.ts`) rejects non-HTTP(S) schemes, embedded credentials, loopback (`localhost`, `127.0.0.1`, `::1`, `0.0.0.0`), cloud metadata (`169.254.169.254`), and private RFC1918 ranges on user-submitted URLs (`curatedSkill.schema.ts`); `assertAllowedOutboundUrl` enforces strict HTTPS hostname allowlist (`['openrouter.ai', 'generativelanguage.googleapis.com']`) before server-side `fetch`. | `server/tests/owasp-top10.test.ts`, `server/tests/ai.test.ts` |

### Cross-Origin Auth Note (GitHub Pages ↔ Cloudflare Workers / Render)
Because the static SPA is hosted on `github.io` and the API runs on `workers.dev` (or `onrender.com`), Prompt Hub uses stateless `Authorization: Bearer <jwt>` headers with explicit CORS origin whitelisting rather than third-party cookies (documented in [ADR-003](./decisions/ADR-003-jwt-auth-and-rbac.md) and [ADR-006](./decisions/ADR-006-cloudflare-workers-and-d1-backend.md)). Strict CSP, React auto-escaping, and zero raw HTML injection mitigate XSS token theft risk.

---

<!-- SOURCE: docs/PRESENTATION_NOTES.md -->

# Presentation Notes

## Presentation Outline & Speaker Notes — Prompt Hub (`v1.1.2`)

Target deliverable: 6-slide presentation deck ([`docs/PromptHub-Presentation.pptx`](./PromptHub-Presentation.pptx)) plus individual walkthrough notes for live demonstration.

- **Live Frontend (GitHub Pages):** `https://dabnoregret.github.io/prompt-hub/`
- **Live Backend API (Cloudflare Workers):** `https://prompthub-api.ketoanport2.workers.dev/api/health`
- **Local Full-Stack Container Deploy:** `docker compose up --build` (`http://localhost:8080`)

### 6-Slide Deck Structure

1. **Slide 1 — Prompt Hub: Code Snippets, AI Prompts & `SKILL.md` Vault** (`v1.1.2`)
   - Product tagline: *Store, categorize, preview, test, and share reusable code snippets, parameterized `{{variable}}` prompts, portable `SKILL.md` blueprints, and curated AI harness plugins — now with entry comments, author search, and custom languages.*
   - Team roster & roles:
     - **Dabber** (`@DABnoREGRET`) — Project Manager & Full-Stack Tech Lead
     - **Son Pham** (`@SonPham15`) — Backend Auth, RBAC, Taxonomy, Curated Skills API & OWASP Top 10 Security
     - **Nguyễn Phan Anh** (`@phanh1475`) — Frontend UI Overhaul, Discovery, Structured Previewer, Bookmarks & Admin UI
2. **Slide 2 — Git Flow, Reviews & Release Automation**
   - Feature-branch workflow (`feature/*` / `hotfix/*` / `security/*` → `dev` staging → `main` release; the `prod` branch was retired), cross-member reviews, GitHub Actions CI on every push, GitHub Pages deploys from `dev` & `main`, Cloudflare Workers deploy (`wrangler.toml` / `deploy-worker.yml`), and the Release workflow that auto-publishes `vX.Y.Z` from the top `CHANGELOG.md` section.
3. **Slide 3 — Entry Comments, Author Search, Previewer & RBAC**
   - 3 vault entry types (`SNIPPET`, `PROMPT`, `SKILL`), entry **comment section** (public read / authenticated post, 1–2000 chars), Explore search that also matches **author username**, and the **Custom language** option on the entry form.
   - YAML frontmatter manifest card, line/token telemetry, `Formatted Preview` / `Raw Source` modes, Explore **Quick Preview** modal, and the `{{variable}}` Prompt Playground.
   - Single-box Email-or-Username login with **persistent sessions** + `/account` settings page, **dockable AI Assistant** panel, and the Guest / User / Admin RBAC matrix.
4. **Slide 4 — Full-Stack Architecture & Deployment** (full-bleed diagram)
   - Architecture flow: Browser → GitHub Pages (static SPA) → REST + JWT → Express API on Cloudflare Workers (`nodejs_compat` + `httpServerHandler`) → Cloudflare D1 (`prompthub-db`, 8 tables) with Hyperdrive/PostgreSQL & embedded PGlite local fallback and OpenRouter free-only AI calls.
   - Speaker backup — Docker stack: multi-stage Node 22 Alpine API `Dockerfile`, multi-stage Nginx `client/Dockerfile` (`/api/` reverse proxy + CSP), and `docker-compose.yml` (`postgres:16-alpine` + `api` + `web`).
5. **Slide 5 — Quality & Security: 107 Tests · 29 Files · Zero Type Errors**
   - Test split bar chart: **65 server** (Vitest + Supertest) vs **42 client** (Vitest + React Testing Library) — **107 tests in 29 files**, all green on `main`.
   - Compliance badges: OWASP Top 10 · WCAG 2.2 AA · Strict TypeScript · Zod + Helmet.
   - **Security** column: strict helmet CSP / `X-Frame-Options: DENY`, HS256 JWT pinning + 12-round bcrypt, scoped rate limits + SSRF URL guards, redacted audit logging, production secret fail-fast checks.
   - **Accessibility** column: axe-core regression suite in CI, ModalDialog focus trap & ARIA roles, keyboard navigation, dark-theme contrast remediation, region roles on scrollable code blocks.
6. **Slide 6 — Live Demo Walkthrough & OpenRouter Free AI Vault Assistant**
   - End-to-end live walkthrough script: Quick Preview, **author search + comments**, frontmatter/Playground interpolation, **Custom language** entry creation, `/account` settings, **dockable AI Assistant** (`explain`, `improve`, `suggest-tags` powered by **OpenRouter free-only models** `openrouter/free` / `*:free` with deterministic offline fallback), and the Admin telemetry console.

### Individual Member Demo & Speaking Breakdown

#### 1. Dabber (`@DABnoREGRET`) — Lead Walkthrough (~3 min)
- Present system architecture (GitHub Pages ↔ Cloudflare Workers API ↔ D1 `prompthub-db` + Docker Compose Postgres stack), the 8-table database schema (migrations `001`–`003`), and the `hotfix/*` / `dev` → `main` release workflow.
- Demonstrate creating a parameterized `PROMPT` or `SKILL` entry with `{{variables}}`, running the **AI Vault Assistant** (showing live **OpenRouter Free AI** results), and testing live interpolation in the **Prompt Playground**.

#### 2. Son Pham (`@SonPham15`) — Auth, RBAC, Curated Skills API & OWASP Top 10 Hardening (~2 min)
- Explain single-box Email-or-Username login (`bcryptjs` 12 rounds + timing-equalized comparison + HS256-pinned JWT + Zod validation) and demonstrate `422` validation errors, `403` ownership blocks, and SSRF URL rejection (`169.254.169.254` blocked).
- Highlight [OWASP_TOP_10.md](./OWASP_TOP_10.md): strict `helmet` CSP, `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store`, scoped rate limiters, and redacted security audit logging.

#### 3. Nguyễn Phan Anh (`@phanh1475`) — Studio UI, Structured Previewer, Curated Skills & Bookmarks (~2 min)
- Walk through Dark/Light studio theme toggle, Explore search/filter/sort (type an **author username** to filter by author), **Quick Preview** modal, and `/entries/:id` YAML frontmatter manifest + `Formatted Preview` / `Raw Source` toggle.
- Demonstrate the entry **comment section** (post a comment signed in; guest sees the sign-in CTA), the **Custom language** option on `/new`, `/skills` → `/skills/:slug` detail page (`Copy Install`, `Copy SKILL.md`, `Download SKILL.md`), `/bookmarks` live removal, persistent login + `/account` settings, the **dockable AI Assistant** panel, and `/admin` Platform Telemetry, Topics, and Workspace Account Moderation console.

---

<!-- SOURCE: docs/decisions/ADR-001-monorepo-and-tech-stack.md -->

# ADR-001 Monorepo & Tech Stack

## ADR-001: Monorepo Workspaces and React + Express TypeScript Stack

### Status
Accepted

### Date
2026-11-25

### Context
Prompt Hub requires a React single-page frontend hosted on GitHub Pages, a Node.js REST API hosted on Render, and a shared relational database. A 3-person team working over a 1-week sprint needs fast local startup, consistent TypeScript conventions, and isolated CI checks without coordinating across multiple Git repositories.

### Decision
Use a single **npm workspaces** monorepo containing `client/` (React 19, TypeScript, Vite, Tailwind CSS, React Router) and `server/` (Node.js 22, Express, TypeScript, Zod), with root scripts orchestrating lint, typecheck, test, and build across both packages.

### Alternatives Considered

#### Two Separate Repositories (`prompthub-web` and `prompthub-api`)
- Pros: Independent CI triggers per repo.
- Cons: Doubles PR coordination overhead for a 1-week sprint, splits documentation/ERD out of sync with code, and complicates end-to-end onboarding for reviewers cloning the project.
- Rejected: Higher coordination friction with no benefit for a 3-developer team.

#### Next.js Full-Stack Monolith
- Pros: Unified routing and server actions.
- Cons: Next.js SSR features cannot deploy to static GitHub Pages without losing server routes, and couples UI and API instead of exposing a clean layered Express REST API (`routes / controllers / services / models`).
- Rejected: Incompatible with the static GitHub Pages + separate Render Node.js REST API architecture.

### Consequences
- Single `git clone` + `npm install` + `npm run dev` boots the entire full-stack environment.
- `client/` builds to static assets (`client/dist`) deployable directly to GitHub Pages, while `server/` builds independently for Render.
- Shared documentation (`SPEC.md`, `CAPABILITY_MAP.md`, `docs/`) stays versioned alongside every feature PR.

---

<!-- SOURCE: docs/decisions/ADR-002-postgresql-with-pglite-fallback.md -->

# ADR-002 PostgreSQL with PGlite Fallback

## ADR-002: PostgreSQL 16 in Production with PGlite Fallback for Zero-Install Local Dev & Tests

### Status
Accepted

### Date
2026-11-25

### Context
Prompt Hub models relational data (`users`, `categories`, `entries`, `tags`, `entry_tags`, `bookmarks`) with strict primary keys, foreign keys, `CHECK` constraints, and `ON DELETE CASCADE` rules. In production, Render provisions Managed PostgreSQL 16. However, contributors and CI/local reviewers may not have Docker or a local `postgres` daemon installed.

### Decision
Write all DDL migrations and parameterized queries in standard **PostgreSQL SQL**, and abstract connection pooling behind a thin `server/src/db/client.ts` interface:
- When `USE_PGLITE=false` (Render production or local Postgres): use `pg.Pool` with `DATABASE_URL`.
- When `USE_PGLITE=true` (default local dev and Vitest integration tests): use `@electric-sql/pglite`, an embedded PostgreSQL engine compiled to WebAssembly.

### Alternatives Considered

#### Require Local PostgreSQL or Docker Only
- Pros: Single driver (`pg`).
- Cons: Blocks developers or reviewers on machines without `psql` or Docker from running `npm run dev` or `npm test` out of the box.
- Rejected: Violates the zero-friction clone-and-run requirement.

#### Use SQLite Locally and PostgreSQL in Production
- Pros: Fast local file DB.
- Cons: SQL dialect drift (`SERIAL` vs `AUTOINCREMENT`, `ILIKE` vs `LIKE`, `TIMESTAMPTZ`, parameter placeholders `$1` vs `?`) introduces production-only bugs.
- Rejected: PGlite executes genuine PostgreSQL SQL, preventing dialect drift.

### Consequences
- Every integration test in `server/tests/` spins up an isolated, real PostgreSQL schema in memory in milliseconds.
- Anyone cloning the repo can run `npm install && npm run db:migrate && npm run db:seed && npm run dev` without installing database servers.
- Production deploys on Render still use `pg.Pool` against Render Managed PostgreSQL (`USE_PGLITE=false`).

---

<!-- SOURCE: docs/decisions/ADR-003-jwt-auth-and-rbac.md -->

# ADR-003 JWT Auth & RBAC

## ADR-003: Bearer JWT Authentication and Server-Side RBAC over Cross-Origin Cookies

### Status
Accepted

### Date
2026-11-25

### Context
Prompt Hub's frontend is hosted on **GitHub Pages** (`https://<user>.github.io`) while the backend API runs on **Render** (`https://<service>.onrender.com`). These are distinct top-level sites (cross-site requests). Modern browsers (Safari ITP, Chrome third-party cookie restrictions) block or drop `SameSite=Lax`/`Strict` cookies across separate origins, and `SameSite=None; Secure` requires careful domain alignment that frequently breaks on public `.github.io` / `.onrender.com` suffixes.

### Decision
Authenticate API requests using stateless **JSON Web Tokens (`jsonwebtoken`)** passed via `Authorization: Bearer <token>` headers, backed by `bcryptjs` (cost factor 10) password hashing and strict server-side RBAC middlewares (`authenticate`, `optionalAuth`, `requireRole('ADMIN')`).

### Alternatives Considered

#### Express Session Cookies (`express-session`)
- Pros: Server-side session revocation without token blacklists.
- Cons: Cross-site cookie blocking between `github.io` and `onrender.com` breaks login persistence in standard browser configurations; requires sticky session store (`connect-pg-simple`).
- Rejected: Unreliable across GitHub Pages and Render free-tier domains.

### Consequences
- Cross-origin requests from GitHub Pages to Render succeed reliably across all browsers when paired with explicit `CORS_ORIGIN` configuration.
- `users.is_active` is checked on `/api/auth/login` and `/api/auth/me` (and protected mutations) so deactivated users cannot continue using active accounts.
- Token expiry (`JWT_EXPIRES_IN=7d`), `helmet` security headers, and `express-rate-limit` on `/api/auth/*` mitigate brute-force and header tampering risks.

---

<!-- SOURCE: docs/decisions/ADR-004-github-pages-and-render-hosting.md -->

# ADR-004 GitHub Pages & Render Hosting

## ADR-004: Static GitHub Pages Frontend and Render Blueprint Backend Hosting

### Status
Accepted (cloud backend hosting superseded by [ADR-006](./ADR-006-cloudflare-workers-and-d1-backend.md) in `v1.1.2`)

### Date
2026-11-25

### Context
Prompt Hub must be publicly accessible online with zero hosting cost while maintaining clean separation between the React SPA and the Node.js + PostgreSQL backend.

### Decision
1. **Frontend on GitHub Pages**: Build `client/` via GitHub Actions (`.github/workflows/deploy-pages.yml`) with `VITE_BASE_PATH=/prompt-hub/` and deploy via `actions/deploy-pages@v4`. Use `HashRouter` in React Router so client-side deep links (e.g., `/#/entries/5`, `/#/vault`) never trigger GitHub Pages `404` responses on refresh.
2. **Backend & DB on Render**: Define both the Node.js Web Service (`prompthub-api`) and Managed PostgreSQL (`prompthub-db`) declaratively in `render.yaml`, exposing `/api/health` for Render health checks and frontend cold-start readiness probes.

### Alternatives Considered

#### BrowserRouter + `404.html` Hack on GitHub Pages
- Pros: Clean path URLs without `#`.
- Cons: GitHub Pages still logs HTTP `404` network errors on hard refreshes and breaks relative asset loading for nested paths unless carefully rewritten.
- Rejected: `HashRouter` is deterministic and works identically on localhost and `/prompt-hub/` subpaths.

#### Hosting Frontend & Backend Together on a Single Render Instance
- Pros: Same-origin requests.
- Cons: Misses the explicit requirement to host the frontend on GitHub Pages and Render as the backend.
- Rejected.

### Consequences
- Frontend updates deploy automatically on merges to `main` via GitHub Actions.
- Render free-tier web services sleep after 15 minutes of inactivity; `apiClient.ts` handles slow initial responses gracefully with a non-blocking "Waking up API server..." indicator.

---

<!-- SOURCE: docs/decisions/ADR-005-openrouter-free-models-and-owasp-hardening.md -->

# ADR-005 OpenRouter Free Models & OWASP Hardening

## ADR-005: OpenRouter Free-Only AI Provider & OWASP Top 10 Hardening Controls

### Status
Accepted

### Date
2026-11-29

### Context
Prompt Hub's AI Vault Assistant (`POST /api/ai/analyze`) needs live LLM capabilities without incurring unpredictable API billing, while defending against OWASP Top 10 (2021) and OWASP LLM Top 10 (2025) risks including SSRF (A10), prompt injection (LLM01), unbounded consumption (LLM10), weak JWT verification (A02/A08), and missing audit trails (A09).

### Decision
1. **OpenRouter Free-Only Routing (`server/src/services/ai.service.ts`)**:
   - Prefer OpenRouter (`https://openrouter.ai/api/v1/chat/completions`) when `OPENROUTER_API_KEY` is configured, strictly constrained by `isFreeOpenRouterModel` / `resolveFreeOpenRouterModel` so only `openrouter/free` or model IDs ending in `:free` are ever requested. Any paid model string is automatically coerced to `openrouter/free`.
   - Retain Google Gemini (`GEMINI_API_KEY`) as secondary fallback and the deterministic heuristic analyzer as guaranteed offline fallback.
   - Strip optional Markdown code fences (`extractJsonBlock`), accept `improvedContent: null`, and slice list lengths cleanly in `geminiOutputSchema` so diverse free models parse reliably.
2. **OWASP Top 10 Controls (`docs/OWASP_TOP_10.md`)**:
   - Pin JWT signing and verification to `HS256` (`server/src/utils/jwt.ts`) and fail fast in production if `JWT_SECRET` is weak (`assertProductionSecrets`).
   - Increase production `bcryptjs` cost to `12` rounds and equalize login timing with a dummy bcrypt compare when an email/username does not exist.
   - Enforce `isSafePublicHttpUrl` on user-submitted URLs and `assertAllowedOutboundUrl` (`['openrouter.ai', 'generativelanguage.googleapis.com']`) before outbound server fetches.
   - Isolate untrusted user content inside `<untrusted_content>` tags (LLM01), rate-limit `/api`, `/api/auth/*`, and `/api/ai/analyze` (LLM10), enforce strict CSP + `X-Frame-Options: DENY` + `Cache-Control: no-store` on sensitive routes, and emit redacted security audit events (`server/src/utils/securityLogger.ts`).

### Alternatives Considered
- **Unrestricted Paid LLM Models**: Rejected due to billing exposure on a public demo deployment.
- **Offline Heuristic Only**: Rejected because live LLM analysis provides substantially richer explanations and prompt/skill refinements when a free-tier key is available.

### Consequences
- Zero-cost live AI analysis works in production via `openrouter/free` with automatic fallback across free open-weights providers and deterministic offline fallback if rate-limited.
- Automated Vitest suites remain 100% deterministic and offline by gating external API keys when `NODE_ENV === 'test'`.
- All 10 OWASP categories have concrete server-side enforcement and automated regression tests (`server/tests/owasp-top10.test.ts`).

---

<!-- SOURCE: docs/decisions/ADR-006-cloudflare-workers-and-d1-backend.md -->

# ADR-006 Cloudflare Workers & D1 Backend

## ADR-006: Cloudflare Workers and D1 Backend Hosting

### Status
Accepted

### Date
2026-12-15

### Context
The Render `prompthub-api-dev` deployment tracked the pre-PR `#29` `dev` branch and suffered cold-start latency and branch drift, returning `404 Route GET/POST /api/entries/:id/comments not found` even after comments were merged on `main`. Additionally, running the backend on Cloudflare Workers removes free-tier sleep delays and keeps edge latency low in APAC.

### Decision
1. **Cloudflare Workers Runtime (`server/src/worker.ts`, `server/wrangler.toml`)**: Run the existing Express API on Cloudflare Workers via `nodejs_compat` and `httpServerHandler` (`cloudflare:node`), resolving Worker bindings dynamically (`setWorkerEnv`) and replacing `setInterval`-based rate-limit storage with `TimerFreeMemoryStore`.
2. **Cloudflare D1 (`prompthub-db`) with Hyperdrive/PostgreSQL Compatibility**: Add `createD1Client` (`server/src/db/d1.ts`) translating PostgreSQL `$1`, `ILIKE`, `NOW()`, `::int`/`::text`, and `ARRAY_AGG` queries to SQLite/D1 alongside `D1_EMBEDDED_MIGRATIONS`, while keeping Hyperdrive/`pg` and local `PGlite` (`server/src/db/pglite.ts`) fully supported and aliasing `@electric-sql/pglite` and `iconv-lite` out of Worker bundles.
3. **Worker-Safe Password Hashing**: Use native Web Crypto PBKDF2-SHA256 (`100,000` iterations) inside Worker isolates so auth and seeding stay well within Worker CPU budgets, while preserving `bcryptjs` for Node/Docker/tests.

### Consequences
- Production API (`https://prompthub-api.ketoanport2.workers.dev/api`) runs directly on Cloudflare Workers + D1 (`prompthub-db`) with zero cold-start sleep and automated schema migration/seeding.
- GitHub Pages `VITE_API_BASE_URL` points to the Cloudflare Workers `/api` URL; Docker Compose and `render.yaml` remain available for self-hosted or PostgreSQL-based deployments.
