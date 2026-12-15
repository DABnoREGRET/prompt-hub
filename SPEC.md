# Spec: Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault — V1

Source capability map: [CAPABILITY_MAP.md](./CAPABILITY_MAP.md)

## Objective

Prompt Hub is a collaborative web vault for developers and technical teams to store, organize, search, preview, test, and share reusable code snippets (`SNIPPET`), parameterized AI prompts (`PROMPT`), copy-paste `SKILL.md` agent workflows (`SKILL`), and an admin-curated directory of popular skills and plugins for AI coding harnesses.

- **Guest** visitors can browse public entries, filter/search/sort the catalog, inspect formatted YAML frontmatter and code in Quick Preview modals or detail pages, browse `/skills` and `/skills/:slug` curated harness skills, and test `{{variable}}` templates in the interactive Prompt Playground.
- **Authenticated Users (`USER`)** can sign in with email or username in the same input box, create/edit/delete their own snippets, prompts, and `SKILL.md` workflows, toggle `PUBLIC`/`PRIVATE` visibility, manage personal bookmarks (`/bookmarks`), and invoke the AI Vault Assistant (`/api/ai/analyze`).
- **Administrators (`ADMIN`)** can publish/feature/delete curated AI harness skills, manage taxonomy topics/categories, review platform telemetry, and activate/deactivate user accounts on `/admin`.

## Tech Stack

- **Frontend (`client/`)**: React 19, TypeScript 5, Vite 6, Tailwind CSS, React Router v6 (`HashRouter` for zero-config GitHub Pages deep-link support), Zod, Lucide icons, Vitest + React Testing Library.
- **Backend (`server/`)**: Node.js 22+ / Cloudflare Workers (`nodejs_compat` + `httpServerHandler`), Express 4, TypeScript 5, Cloudflare D1 (`d1.ts`), `pg` (Hyperdrive / PostgreSQL) + `@electric-sql/pglite` (embedded local PostgreSQL WASM), `bcryptjs` / Web Crypto PBKDF2-SHA256, `jsonwebtoken` (HS256 pinned), `zod`, `helmet`, `cors`, `express-rate-limit`, Vitest + Supertest.
- **AI Vault Assistant**: OpenRouter free-only models (`openrouter/free` / `*:free` enforced via `isFreeOpenRouterModel`), optional Google Gemini fallback, and deterministic offline heuristic analyzer (`AiAssistantPanel` anchored bottom-right without hover effects).
- **Database**: Cloudflare D1 (`prompthub-db` in cloud production; `postgres:16-alpine` in Docker Compose; `@electric-sql/pglite` locally).
- **Hosting & CI/CD**:
  - Frontend static bundle on **GitHub Pages** via GitHub Actions (`actions/deploy-pages@v4`) or self-hosted **Nginx 1.27 Alpine** container (`client/Dockerfile`).
  - Backend REST API + database on **Cloudflare Workers + D1** (`server/wrangler.toml`, `.github/workflows/deploy-worker.yml`), optional **Render** (`render.yaml`), or self-hosted **Docker Compose** (`Dockerfile` + `docker-compose.yml`).

## Commands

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

## Project Structure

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
│   ├── PRESENTATION_NOTES.md          # 18-slide (30-min) deck outline & speaker breakdown
│   ├── PromptHub-Presentation.pptx    # Generated 18-slide (30-min) presentation deck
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

## Code Style

### Consistent REST Error Envelope & Boundary Validation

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

### Container / Presentational Split (Frontend)

Route pages manage async states (`loading`, `empty`, `error`, `success`); leaf components accept typed props and callbacks, keeping UI primitives decoupled and accessible.

## Testing Strategy

- **Backend Integration & Security (`server/tests/`, 15 files / 58 tests)**: Vitest + Supertest against in-memory `@electric-sql/pglite`:
  - Auth flows (`register`, duplicate email/username `409`, `login` by email OR username, bcrypt hash check, timing-equalized `401`, `/me` token guard, deactivated user `403`).
  - RBAC & Ownership (`403` on non-owner mutations, `403` on non-admin routes, `SELF_DEACTIVATION_FORBIDDEN` `400`).
  - Entries (`SNIPPET`, `PROMPT`, `SKILL`) CRUD, search (`q`, incl. author-username matching), filters, sort, pagination, bookmarks, categories, tags, and Curated Harness Skills (`/api/curated-skills` & `/api/curated-skills/:slugOrId`).
  - Comments (`comments.test.ts`: public list, authenticated trimmed create, `422` blank, `404` missing entry, `401` unauthenticated create, `403` private-entry access), author search (`entry-search-author.test.ts`), and custom language (`entry-custom-language.test.ts`).
  - AI Assistant (`openrouter/free` & `*:free` enforcement, JSON fence extraction, null-field resilience, deterministic heuristic fallback).
  - OWASP Top 10 verification (`owasp-top10.test.ts`: strict CSP, `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store`, HS256 pinning rejecting `alg: none`, fail-fast `assertProductionSecrets`, AI rate limiter, redacted audit logging, SSRF URL blocking).
  - Container config verification (`docker-config.test.ts`).
- **Frontend Component Tests (`client/tests/`, 13 files / 42 tests)**: Vitest + React Testing Library covering email/username login, form validation (incl. custom language), Explore search/filter/sort/URL sync, Quick Preview modal, `EntryContentPreview` YAML frontmatter & Raw Source toggle, `EntryComments`, `PromptPlayground`, `CuratedSkillDetailPage`, `BookmarksPage`, `AiAssistantPanel`, dark/light theme toggle, and `/admin` console.

## Boundaries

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

## Success Criteria

- End-to-end flow operates across React frontend (GitHub Pages / Nginx) → Express REST API (Render / Docker) → PostgreSQL 16 database.
- Registration, email-or-username login, logout, and persistent session restoration work with hashed passwords and HS256 JWTs.
- Full `SNIPPET`, `PROMPT`, and `SKILL` (`SKILL.md`) CRUD with Structured Previewer, Quick Preview, Prompt Playground, Search, Filters, Sort, Pagination, and Bookmarks works end-to-end.
- Curated AI Harness Skills directory (`/skills`) and detail pages (`/skills/:slug`) work for guests and are manageable by `ADMIN` via `/admin`.
- All OWASP Top 10 controls are enforced and covered by automated tests (`docs/OWASP_TOP_10.md`).
- Anyone cloning the repository can run locally via `npm run dev` (`PGlite`) or full-stack via `docker compose up --build`.

## Out of Scope (Deferred to V2)

- **OAuth / Social Login (GitHub/Google)**: Deferred to keep V1 auth self-contained without external OAuth app secrets.
- **Real-time Multiplayer Editing**: Deferred; V1 focuses on single-author edits and team discovery/bookmarking.
- **Version History Diff Viewer**: Deferred; V1 tracks `updated_at` timestamps on entries without storing historical snapshots.
- **IDE / Browser Extensions**: Deferred until V1 REST API stabilizes.
