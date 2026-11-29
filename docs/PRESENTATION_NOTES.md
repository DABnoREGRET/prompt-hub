# Presentation Outline & Speaker Notes — Prompt Hub (`v1.0.1`)

Target deliverable: 5-slide presentation deck ([`docs/PromptHub-Presentation.pptx`](./PromptHub-Presentation.pptx)) plus individual walkthrough notes for live demonstration.

- **Live Frontend (GitHub Pages):** `https://dabnoregret.github.io/prompt-hub/`
- **Live Backend API (Render):** `https://prompthub-api-dev.onrender.com/api/health`
- **Local Full-Stack Container Deploy:** `docker compose up --build` (`http://localhost:8080`)

## 5-Slide Deck Structure

1. **Slide 1 — Prompt Hub: Code Snippets, AI Prompts & `SKILL.md` Vault**
   - Product tagline: *Store, categorize, preview, test, and share reusable code snippets, parameterized `{{variable}}` prompts, portable `SKILL.md` blueprints, and curated AI harness plugins.*
   - Team roster & roles:
     - **Dabber** (`@DABnoREGRET`) — Project Manager & Full-Stack Tech Lead
     - **Son Pham** (`@SonPham15`) — Backend Auth, RBAC, Taxonomy, Curated Skills API & OWASP Top 10 Security
     - **Nguyễn Phan Anh** (`@phanh1475`) — Frontend UI Overhaul, Discovery, Structured Previewer, Bookmarks & Admin UI
2. **Slide 2 — Work Division & Git Collaboration Workflow**
   - Feature-branch workflow (`feature/*` / `hotfix/*` / `security/*` → `dev` staging → `prod` & `main`), 22 PRs across 3 real GitHub accounts, cross-member reviews, and automated GitHub Actions CI + GitHub Pages deploy.
   - Incremental TDD quality bar: **76 automated Vitest tests** (`20` files: 27 client RTL + 49 server Supertest), strict TypeScript checks, Zod boundary validation, and full OWASP Top 10 verification.
3. **Slide 3 — Core Features, Structured Previewer & RBAC**
   - 3 vault entry types (`SNIPPET`, `PROMPT`, `SKILL`), YAML frontmatter manifest card, line/token telemetry, `Formatted Preview` / `Raw Source` modes, and Explore **Quick Preview** modal.
   - Single-box Email-or-Username login, Dedicated Curated Skill Detail pages (`/skills/:slug`), `/bookmarks`, and Guest / User / Admin RBAC matrix.
4. **Slide 4 — Technical Architecture, Database ERD & Docker / Cloud Deployment**
   - Cloud Stack: React 19 + Vite + Tailwind (`HashRouter`) on **GitHub Pages**; Node 22 + Express + TypeScript on **Render Web Service**; PostgreSQL 16 (7 normalized tables including `curated_skills` + embedded `PGlite` fallback).
   - Docker Stack: Multi-stage Node 22 Alpine API `Dockerfile`, multi-stage Nginx `client/Dockerfile` (`/api/` reverse proxy + CSP), and `docker-compose.yml` (`postgres:16-alpine` + `api` + `web`).
5. **Slide 5 — Live Demo Walkthrough & OpenRouter Free AI Vault Assistant**
   - End-to-end live walkthrough script + AI Vault Assistant (`explain`, `improve`, `suggest-tags` powered by **OpenRouter free-only models** `openrouter/free` / `*:free` with deterministic offline fallback).

## Individual Member Demo & Speaking Breakdown

### 1. Dabber (`@DABnoREGRET`) — Lead Walkthrough (~3 min)
- Present system architecture (GitHub Pages ↔ Render API ↔ PostgreSQL + Docker Compose stack), 7-table database ERD, and repo PR workflow.
- Demonstrate creating a parameterized `PROMPT` or `SKILL` entry with `{{variables}}`, running the **AI Vault Assistant** (showing live **OpenRouter Free AI** results), and testing live interpolation in the **Prompt Playground**.

### 2. Son Pham (`@SonPham15`) — Auth, RBAC, Curated Skills API & OWASP Top 10 Hardening (~2 min)
- Explain single-box Email-or-Username login (`bcryptjs` 12 rounds + timing-equalized comparison + HS256-pinned JWT + Zod validation) and demonstrate `422` validation errors, `403` ownership blocks, and SSRF URL rejection (`169.254.169.254` blocked).
- Highlight [OWASP_TOP_10.md](./OWASP_TOP_10.md): strict `helmet` CSP, `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store`, scoped rate limiters, and redacted security audit logging.

### 3. Nguyễn Phan Anh (`@phanh1475`) — Studio UI, Structured Previewer, Curated Skills & Bookmarks (~2 min)
- Walk through Dark/Light studio theme toggle, Explore search/filter/sort, **Quick Preview** modal, and `/entries/:id` YAML frontmatter manifest + `Formatted Preview` / `Raw Source` toggle.
- Demonstrate `/skills` → `/skills/:slug` detail page (`Copy Install`, `Copy SKILL.md`, `Download SKILL.md`), `/bookmarks` live removal, and `/admin` Platform Telemetry, Topics, and Workspace Account Moderation console.
