# Capability Map: Prompt Hub — Code Snippets, AI Prompts & `SKILL.md` Vault

## Module Overview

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

## Build Order & Dependency Graph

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

## Module Spec & Documentation Index

- Master V1 Specification: [SPEC.md](./SPEC.md)
- Functional Specification & Use Cases: [FUNCTIONAL_SPECIFICATION.md](./FUNCTIONAL_SPECIFICATION.md)
- Implementation & Deployment Guide (Docker + Cloud): [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
- Database Schema & ERD: [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md)
- OWASP Top 10 Security Matrix: [docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md)
- Architecture Decisions: [docs/decisions/](./docs/decisions/)
- Release History: [CHANGELOG.md](./CHANGELOG.md)
