# Presentation Outline & Speaker Notes — Prompt Hub

Target deliverable: 18-slide, 30-minute technical presentation deck ([`docs/PromptHub-Presentation.pptx`](./PromptHub-Presentation.pptx)) with cohesive slide transitions and entrance animations, detailed architecture, feature walkthrough, TypeScript code showcase, security/quality verification, and live demo runbook. Every slide includes embedded speaker notes and timing cues (`00:00–30:00 + Q&A`).

## Team & Speaker Allocation

- **Dabber (`@DABnoREGRET`) — Tech Lead & Cloud/Edge Architecture:** Overview, edge architecture (`GitHub Pages` + `Cloudflare Workers` + `D1`), Worker bridge, DB adapters, code walkthrough (`worker.ts`, `d1.ts`, `password.ts`), and full-stack orchestration.
- **Son Pham (`@SonPham15`) — Backend & Security:** 4-stage Express pipeline, comment RBAC/Zod boundaries, OpenRouter free-only AI & SSRF guards, Vitest/Supertest suite (65 backend tests), and OWASP Top 10 / LLM Top 10 compliance.
- **Nguyễn Phan Anh (`@phanh1475`) — Frontend & Studio UX:** Explore filters, formatted previewer, Prompt Playground, fixed bottom-right AI Dock, curated `/skills` catalog, Studio themes, and WCAG 2.2 AA (`axe-core`) frontend verification (42 client tests).

## 18-Slide Deck Structure (30 Minutes)

| Slide | Time | Block / Section | Slide Title | Speaker |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `00:00–01:00` | Cover | **Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault** | Dabber |
| 2 | `01:00–02:00` | Agenda | **30-Minute Walkthrough Structure** (5 blocks) | Dabber |
| 3 | `02:00–04:00` | Overview | **Three Reusable Artifacts in One Vault** (`SNIPPET`, `PROMPT`, `SKILL`) | Dabber |
| 4 | `04:00–04:30` | Section 01 | **Section 01 · Feature Showcase** (4 min) | Phan |
| 5 | `04:30–06:00` | Features | **Explore Search & Structured Previewer** (`EXPLORE + PREVIEW`) | Phan |
| 6 | `06:00–08:00` | Features | **Playground, Comments & Curated Skills** (`{{variable}}`, `GET/POST comments`, `/skills`) | Phan |
| 7 | `08:00–09:30` | Features | **OpenRouter Free AI & Studio Controls** (3 AI modes, fixed bottom-right AI Dock, themes/RBAC) | Phan |
| 8 | `09:30–10:00` | Section 02 | **Section 02 · Detailed System Architecture** (7 min) | Dabber |
| 9 | `10:00–12:30` | Topology | **GitHub Pages to Cloudflare Workers + D1** (`dabnoregret.github.io` → `prompthub-api.ketoanport2.workers.dev` → `prompthub-db`) | Dabber |
| 10 | `12:30–14:30` | Data Layer | **8-Table Schema & Multi-Engine `DbClient`** (`001–003`, `createD1Client`, `createPgPoolClient`, `createPgliteClient`) | Dabber |
| 11 | `14:30–16:30` | Pipeline | **Four-Stage Express Request Pipeline** (`Edge Guards` → `Zod + Auth` → `Services` → `Models & DB`) | Son |
| 12 | `16:30–17:00` | Section 03 | **Section 03 · Code Showcase** (8 min) | Dabber & Son |
| 13 | `17:00–19:30` | Code 1/4 | **Express 4 on Cloudflare Workers Isolates** (`server/src/worker.ts`, `workerRuntime.ts`, `wrangler.toml`, 288 KB gzip bundle) | Dabber |
| 14 | `19:30–22:00` | Code 2/4 | **D1 SQL Translation & Worker-Safe PBKDF2** (`server/src/db/d1.ts`, `server/src/utils/password.ts`) | Dabber |
| 15 | `22:00–24:00` | Code 3/4 | **Zod Validation & Private Comment Guards** (`entries.routes.ts`, `comment.service.ts` for public `#8` & private `#18`) | Son |
| 16 | `24:00–26:00` | Code 4/4 | **OpenRouter Free Lock & Prompt Isolation** (`ai.service.ts`, `urlSecurity.ts`, `<untrusted_content>`) | Son |
| 17 | `26:00–28:00` | Quality & Security | **107 Tests, OWASP Top 10 & WCAG 2.2 AA** (Bar chart: 13 client / 42 tests + 16 server / 65 tests; CI/CD & deploy workflows) | Son & Phan |
| 18 | `28:00–30:00` | Live Demo & Q&A | **Live Production Walkthrough & Discussion** (6-step flow across GitHub Pages + Cloudflare Workers + D1) | Full Team |

## 6-Step Live Demo Runbook (Slide 18 · `28:00–30:00`)

1. **Explore & Author Search** (`https://dabnoregret.github.io/prompt-hub/`): Filter by `SKILL`, search `@dabber`, open the focus-trapped Quick Preview modal, and copy source.
2. **Comments on Entry `#8` & `#18`**: Read existing comments on public entry `#8`, post a new comment persisted live in Cloudflare D1 (`prompthub-db`), and verify private entry `#18` RBAC (`403` for guests/non-owners, `200` for author/admin).
3. **Playground & Custom Language**: Open a `{{variable}}` `PROMPT`, interpolate inputs live, and save an entry with a custom language label (up to 40 chars).
4. **Bottom-Right AI Dock**: Open the AI Vault Assistant from the fixed bottom-right corner button (zero hover shift), run **Improve** or **Suggest Tags**, and show drawer docking (Left / Right / Bottom).
5. **Curated Skills (`/skills`)**: Open `/skills/:slug`, copy the CLI install command, and download `SKILL.md`.
6. **Admin & Settings (`/admin`, `/account`)**: Show category/topic moderation, admin telemetry, persistent session settings, and Studio Dark/Light theme toggle.
