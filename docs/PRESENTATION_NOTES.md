# Presentation Outline & Speaker Notes — Prompt Hub (`v1.1.0`)

Target deliverable: 6-slide presentation deck ([`docs/PromptHub-Presentation.pptx`](./PromptHub-Presentation.pptx)) plus individual walkthrough notes for live demonstration.

- **Live Frontend (GitHub Pages):** `https://dabnoregret.github.io/prompt-hub/`
- **Live Backend API (Render):** `https://prompthub-api-dev.onrender.com/api/health`
- **Local Full-Stack Container Deploy:** `docker compose up --build` (`http://localhost:8080`)

## 6-Slide Deck Structure

1. **Slide 1 — Prompt Hub: Code Snippets, AI Prompts & `SKILL.md` Vault** (`v1.1.0`)
   - Product tagline: *Store, categorize, preview, test, and share reusable code snippets, parameterized `{{variable}}` prompts, portable `SKILL.md` blueprints, and curated AI harness plugins — now with entry comments, author search, and custom languages.*
   - Team roster & roles:
     - **Dabber** (`@DABnoREGRET`) — Project Manager & Full-Stack Tech Lead
     - **Son Pham** (`@SonPham15`) — Backend Auth, RBAC, Taxonomy, Curated Skills API & OWASP Top 10 Security
     - **Nguyễn Phan Anh** (`@phanh1475`) — Frontend UI Overhaul, Discovery, Structured Previewer, Bookmarks & Admin UI
2. **Slide 2 — Git Flow, Reviews & Release Automation**
   - Feature-branch workflow (`feature/*` / `hotfix/*` / `security/*` → `dev` staging → `main` release; the `prod` branch was retired), **30 PRs** across 3 real GitHub accounts, cross-member reviews, GitHub Actions CI on every push, GitHub Pages deploys from `dev` & `main`, Render API auto-deploy from `main`, and the new Release workflow that auto-publishes `vX.Y.Z` from the top `CHANGELOG.md` section.
3. **Slide 3 — Entry Comments, Author Search, Previewer & RBAC**
   - 3 vault entry types (`SNIPPET`, `PROMPT`, `SKILL`), entry **comment section** (public read / authenticated post, 1–2000 chars), Explore search that also matches **author username**, and the **Custom language** option on the entry form.
   - YAML frontmatter manifest card, line/token telemetry, `Formatted Preview` / `Raw Source` modes, Explore **Quick Preview** modal, and the `{{variable}}` Prompt Playground.
   - Single-box Email-or-Username login with **persistent sessions** + `/account` settings page, **dockable AI Assistant** panel, and the Guest / User / Admin RBAC matrix.
4. **Slide 4 — Full-Stack Architecture & Deployment** (full-bleed diagram)
   - The slide is the generated architecture diagram ([`assets/prompt-hub-architecture.html`](./assets/prompt-hub-architecture.html) → `assets/prompt-hub-architecture.png`): Browser → GitHub Pages (static SPA) → REST + JWT → Express API on Render → PostgreSQL 16 (Render Managed, 8 tables) with the embedded PGlite fallback and OpenRouter free-only AI calls; live URLs are printed under the diagram title.
   - Speaker backup — Docker stack (no longer on the slide): multi-stage Node 22 Alpine API `Dockerfile`, multi-stage Nginx `client/Dockerfile` (`/api/` reverse proxy + CSP), and `docker-compose.yml` (`postgres:16-alpine` + `api` + `web`).
5. **Slide 5 — Quality & Security: 100 Tests · 28 Files · Zero Type Errors**
   - Test split bar chart: **58 server** (Vitest + Supertest) vs **42 client** (Vitest + React Testing Library) — **100 tests in 28 files**, all green on `main`.
   - Compliance badges: OWASP Top 10 · WCAG 2.2 AA · Strict TypeScript · Zod + Helmet.
   - **Security** column: strict helmet CSP / `X-Frame-Options: DENY`, HS256 JWT pinning + 12-round bcrypt, scoped rate limits + SSRF URL guards, redacted audit logging, production secret fail-fast checks.
   - **Accessibility** column: axe-core regression suite in CI, ModalDialog focus trap & ARIA roles, keyboard navigation, dark-theme contrast remediation, region roles on scrollable code blocks.
6. **Slide 6 — Live Demo Walkthrough & OpenRouter Free AI Vault Assistant**
   - End-to-end live walkthrough script: Quick Preview, **author search + comments**, frontmatter/Playground interpolation, **Custom language** entry creation, `/account` settings, **dockable AI Assistant** (`explain`, `improve`, `suggest-tags` powered by **OpenRouter free-only models** `openrouter/free` / `*:free` with deterministic offline fallback), and the Admin telemetry console.

## Individual Member Demo & Speaking Breakdown

### 1. Dabber (`@DABnoREGRET`) — Lead Walkthrough (~3 min)
- Present system architecture (GitHub Pages ↔ Render API ↔ PostgreSQL + Docker Compose stack) using the slide-4 diagram, the 8-table database schema (migrations `001`–`003`), and the `dev` → `main` release workflow.
- Demonstrate creating a parameterized `PROMPT` or `SKILL` entry with `{{variables}}`, running the **AI Vault Assistant** (showing live **OpenRouter Free AI** results), and testing live interpolation in the **Prompt Playground**.

### 2. Son Pham (`@SonPham15`) — Auth, RBAC, Curated Skills API & OWASP Top 10 Hardening (~2 min)
- Explain single-box Email-or-Username login (`bcryptjs` 12 rounds + timing-equalized comparison + HS256-pinned JWT + Zod validation) and demonstrate `422` validation errors, `403` ownership blocks, and SSRF URL rejection (`169.254.169.254` blocked).
- Highlight [OWASP_TOP_10.md](./OWASP_TOP_10.md): strict `helmet` CSP, `X-Frame-Options: DENY`, `X-Request-Id`, `Cache-Control: no-store`, scoped rate limiters, and redacted security audit logging.

### 3. Nguyễn Phan Anh (`@phanh1475`) — Studio UI, Structured Previewer, Curated Skills & Bookmarks (~2 min)
- Walk through Dark/Light studio theme toggle, Explore search/filter/sort (type an **author username** to filter by author), **Quick Preview** modal, and `/entries/:id` YAML frontmatter manifest + `Formatted Preview` / `Raw Source` toggle.
- Demonstrate the entry **comment section** (post a comment signed in; guest sees the sign-in CTA), the **Custom language** option on `/new`, `/skills` → `/skills/:slug` detail page (`Copy Install`, `Copy SKILL.md`, `Download SKILL.md`), `/bookmarks` live removal, persistent login + `/account` settings, the **dockable AI Assistant** panel, and `/admin` Platform Telemetry, Topics, and Workspace Account Moderation console.
