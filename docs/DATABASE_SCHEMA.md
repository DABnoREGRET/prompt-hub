# Database Schema & ERD — Prompt Hub

Reference spec: [SPEC.md](../SPEC.md) | Migrations: `server/src/db/migrations/001_init.sql`, `002_skills_and_curated_catalog.sql`, `003_comments.sql` (plus SQLite/D1 & PostgreSQL embedded equivalents in `server/src/db/migrations.embedded.ts` for Cloudflare Workers `prompthub-db`).

## Entity-Relationship Diagram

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

## Table Definitions & Constraints

### 1. `users`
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

### 2. `categories`
Primary taxonomy for grouping snippets, prompts, and `SKILL.md` workflows (`Backend API`, `React & UI`, `SQL & Data`, `AI System Prompts`, `DevOps & CI`, `Testing & QA`, `Agent Skills`).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Category ID |
| `name` | `VARCHAR(50)` | `NOT NULL UNIQUE` | Display name |
| `slug` | `VARCHAR(60)` | `NOT NULL UNIQUE` | URL-safe filter slug |
| `description` | `TEXT` | `DEFAULT ''` | Short summary |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Creation time |

### 3. `entries`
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

### 4. `tags` & 5. `entry_tags`
Normalized M:N tagging model avoiding duplicated tag text.

- `tags`: `id SERIAL PRIMARY KEY`, `name VARCHAR(24) NOT NULL UNIQUE`
- `entry_tags`: `entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE`, `tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE`, `PRIMARY KEY (entry_id, tag_id)`

### 6. `bookmarks`
Normalized M:N join table tracking saved entries per user. Popularity counts are derived cleanly via `COUNT(bookmarks.entry_id)`.

- `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `PRIMARY KEY (user_id, entry_id)`

### 7. `comments` (`003_comments.sql`)
User comments on entries. Listing is public for `PUBLIC` entries; `PRIVATE` entries restrict reads/writes to the author and admins at the service layer (no separate ACL column). Deleting an entry or user cascades to their comments.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Comment ID |
| `entry_id` | `INTEGER` | `NOT NULL REFERENCES entries(id) ON DELETE CASCADE` | Parent entry |
| `author_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Comment author |
| `content` | `TEXT` | `NOT NULL` | Trimmed body, 1–2000 chars enforced by Zod |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Posted timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Reserved for future edits |

### 8. `curated_skills` (`002_skills_and_curated_catalog.sql`)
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

## Index Strategy

- `idx_entries_visibility_created` on `entries(visibility, created_at DESC)` — accelerates public Explore feed pagination.
- `idx_entries_author` on `entries(author_id, updated_at DESC)` — accelerates `My Vault` queries.
- `idx_entries_category` on `entries(category_id)` and `idx_entries_type` on `entries(entry_type)` — accelerates filtered discovery.
- `idx_entry_tags_tag` on `entry_tags(tag_id)` — accelerates tag-filtered lookups.
- `idx_bookmarks_entry` on `bookmarks(entry_id)` — accelerates bookmark count aggregations for `sortBy=popular`.
- `idx_comments_entry_created` on `comments(entry_id, created_at DESC)` — accelerates per-entry comment listing.
- `idx_comments_author` on `comments(author_id)` — accelerates per-user comment lookups.
- `idx_curated_skills_harness` on `curated_skills(harness)` and `idx_curated_skills_featured` on `curated_skills(is_featured DESC, id ASC)` — accelerates `/skills` directory queries.

## Seed Data Inventory (`server/src/db/seed.ts`)

The idempotent `seed.ts` script populates realistic demo records:
- **4 Users**: 1 `ADMIN` (`admin` / `admin@prompthub.dev`), 3 `USER` accounts (`dabber` / `dab@prompthub.dev`, `sonpham` / `son@prompthub.dev`, `phananh` / `phan@prompthub.dev`).
- **7 Categories**: `Backend API`, `React & UI`, `SQL & Data`, `AI System Prompts`, `DevOps & CI`, `Testing & QA`, `Agent Skills`.
- **14 Tags**: `typescript`, `express`, `react`, `postgres`, `tailwind`, `zod`, `code-review`, `sql-tuning`, `docker`, `testing`, `refactoring`, `api-design`, `skill-md`, `ai-harness`.
- **19 Entries**: `17` `PUBLIC` + `2` `PRIVATE` across `SNIPPET`, `PROMPT`, and `SKILL` (`SKILL.md`) types, plus sample `bookmarks`.
- **6 Curated AI Harness Skills**: Anthropic Official Agent Skills, Superpowers Agentic Dev Workflow, Vercel Labs Agent Skills, Model Context Protocol Reference Servers, Playwright Browser Automation MCP, and Context7 Live Docs MCP.
