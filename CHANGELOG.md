# Changelog

All notable changes to **Prompt Hub** are documented in this file.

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
