# Functional Specification — Prompt Hub

Reference spec: [SPEC.md](./SPEC.md) | Security matrix: [docs/OWASP_TOP_10.md](./docs/OWASP_TOP_10.md)

## 1. System Overview & Actors

Prompt Hub provides a unified developer workspace for storing, categorizing, discovering, previewing, and testing reusable code snippets (`SNIPPET`), parameterized AI prompts (`PROMPT`), portable `SKILL.md` agent workflows (`SKILL`), and curated plugins for AI coding harnesses.

| Actor | Role Code | Description |
|---|---|---|
| **Guest** | `GUEST` | Unauthenticated visitor browsing public entries, inspecting formatted previews, browsing curated AI harness skills, and testing prompt templates locally in-browser |
| **Member User** | `USER` | Registered developer who owns personal/public entries (`SNIPPET`, `PROMPT`, `SKILL`), manages bookmarks, and uses the AI Vault Assistant |
| **Administrator** | `ADMIN` | Platform moderator who manages curated AI harness skills, taxonomy topics/categories, platform telemetry, entry moderation, and workspace account active status |

## 2. Role-Based Permissions Matrix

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

## 3. Core Use Cases

### UC-01: User Registration, Email-or-Username Login, Logout & Session Restore
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Guest submits registration form (`username`, `email`, `password`). Frontend validates fields; backend validates with Zod, checks uniqueness (`409` on duplicate email/username), hashes password with `bcryptjs` (cost 12 in production), persists user with `USER` role, and returns `{ token, user }`.
  2. Existing user submits login entering either their **email or username** in the single `Email or Username` box plus `password`. Backend looks up by case-insensitive `email` or `username` (`findUserRowByEmailOrUsername`), performs constant-time bcrypt verification (with dummy hash on missing user to prevent timing enumeration), enforces `is_active` (`403 ACCOUNT_DEACTIVATED`), and returns an HS256-signed JWT + sanitized user object (`Cache-Control: no-store`).
  3. Frontend persists token in `localStorage` and hydrates `AuthContext` via `GET /api/auth/me`.
  4. Logout clears local token and calls `POST /api/auth/logout`.

### UC-02: Explore Public Vault (List, Search, Filter, Sort, Pagination & Quick Preview)
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Visitor opens Explore (`/`); frontend calls `GET /api/entries?page=1&pageSize=12&sortBy=newest`.
  2. Visitor searches by keyword (`q`, debounced 300ms) across title, description, content, tags, and **author username** (case-insensitive `ILIKE` — searching `dabber` returns that author's posts).
  3. Visitor filters by `type` (`SNIPPET` | `PROMPT` | `SKILL`), `category` (slug), `language`, or `tag`.
  4. Visitor sorts by `newest`, `popular` (bookmark count), or `title`, with URL query params synchronized.
  5. Clicking **Preview** on any `EntryPreviewCard` opens a **Quick Preview** modal displaying formatted YAML frontmatter, highlighted `{{variables}}`, line/token telemetry, copy button, and direct link to `/entries/:id`.

### UC-03: Entry Detail, Structured Previewer & Interactive Prompt Playground
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Selecting any card navigates to `/entries/:id` and fetches `GET /api/entries/:id`.
  2. `EntryContentPreview` extracts YAML frontmatter (`--- ... ---`) into a structured **SKILL.md Frontmatter Manifest** card, highlights `{{variable}}` tokens, displays line count and estimated token count (`~N tokens`), and toggles between **Formatted Preview** and line-numbered **Raw Source**.
  3. One-click **Copy Content** / **Copy SKILL.md** and **Download SKILL.md** trigger clipboard/file download with toast confirmation.
  4. For `PROMPT` entries (and `SKILL` entries containing `{{variables}}`), the **Prompt Playground** parses placeholders into live input fields for real-time interpolation and copying.

### UC-04: Create Snippet, AI Prompt, or `SKILL.md` Workflow
- **Actors**: User, Admin
- **Flow**:
  1. Authenticated user navigates to `/new` (`New Entry`).
  2. Completes `title`, `entryType` (`SNIPPET`, `PROMPT`, or `SKILL`), `language` (choose from the predefined list **or** `Custom language...` with a free-text value, 1–40 chars, lowercased), `categoryId`, `visibility` (`PUBLIC` or `PRIVATE`), optional `description`, `content`, and up to 8 `tags`.
  3. When `entryType === 'SKILL'`, an **Insert SKILL.md Template** button pre-fills valid YAML frontmatter and workflow sections.
  4. Submits `POST /api/entries`; backend validates payload, upserts normalized tags inside a transaction, creates entry with `authorId = req.user.id`, and redirects to `/entries/:id`.

### UC-05: Update Own Entry
- **Actors**: Author (`USER`), Admin (`ADMIN`)
- **Flow**:
  1. Owner clicks **Edit** on `/entries/:id` → opens `/entries/:id/edit` pre-populated from API.
  2. Submits `PATCH /api/entries/:id`; backend verifies `entry.authorId === req.user.id || req.user.role === 'ADMIN'` (`403` otherwise), updates fields & tags, and returns updated record.

### UC-06: Delete Entry
- **Actors**: Author (`USER`), Admin (`ADMIN`)
- **Flow**:
  1. Owner or Admin clicks **Delete** and confirms in modal dialog.
  2. Sends `DELETE /api/entries/:id`; backend enforces ownership/admin RBAC, cascades `entry_tags` & `bookmarks`, and returns `204`.

### UC-07: Personal Vault (`My Vault`)
- **Actors**: User, Admin
- **Flow**:
  1. Authenticated user visits `/vault`; frontend fetches `GET /api/entries/mine` showing both `PUBLIC` and `PRIVATE` entries authored by the user, filterable by visibility and type.

### UC-08: Bookmarks
- **Actors**: User, Admin
- **Flow**:
  1. Clicking the bookmark toggle calls `POST /api/entries/:id/bookmark` or `DELETE /api/entries/:id/bookmark` with optimistic UI update and rollback on error.
  2. Visiting `/bookmarks` calls `GET /api/bookmarks` to list saved public entries with type filter pills (`ALL`, `SNIPPET`, `PROMPT`, `SKILL`) and immediate removal upon unbookmarking.

### UC-09: Admin Console (Telemetry, Curated Skills, Taxonomy Topics & Account Moderation)
- **Actors**: Admin (`ADMIN`)
- **Flow**:
  1. Admin accesses `/admin` (non-admins blocked with `403 — Access Restricted`; API returns `403` and logs `RBAC_ACCESS_DENIED`).
  2. **Platform Telemetry** displays live totals from `GET /api/admin/stats` (total entries, `SKILL.md` entries, curated skills, active/total users, topics, bookmarks).
  3. **Curated Harness Skills** form creates, features/unfeatures, and deletes curated skill records (`POST/PATCH/DELETE /api/curated-skills`).
  4. **Vault Taxonomy Topics** manages categories (`POST/DELETE /api/categories`).
  5. **Workspace Accounts** lists users (`GET /api/admin/users`, omitting `password_hash`) and toggles active status (`PATCH /api/admin/users/:id/status`), blocking self-deactivation (`400 SELF_DEACTIVATION_FORBIDDEN`) and logging `ADMIN_USER_STATUS_CHANGED`.

### UC-10: AI Vault Assistant (`/api/ai/analyze`)
- **Actors**: User, Admin
- **Flow**:
  1. In Entry Editor or Detail view, user clicks **Explain**, **Improve**, or **Suggest Tags**.
  2. Backend `POST /api/ai/analyze` (rate-limited via `createAiRateLimiter`) wraps untrusted content in `<untrusted_content>` tags and routes to **OpenRouter free-only models** (`openrouter/free` / `*:free` enforced by `isFreeOpenRouterModel`) when `OPENROUTER_API_KEY` is configured, falling back to Google Gemini (if `GEMINI_API_KEY` is set) or the deterministic offline heuristic analyzer so the feature always succeeds cleanly.

### UC-11: Curated AI Harness Skills Directory (`/skills`) & Detail Page (`/skills/:slug`)
- **Actors**: Guest, User, Admin
- **Flow**:
  1. Visitor opens `/skills`, searches by keyword or filters by target harness (`Claude Code`, `MCP / Browser`, `Universal SKILL.md`, etc.), copies CLI install commands or `SKILL.md` starters, and follows verified Repository/Docs links.
  2. Clicking any skill title or **View Skill Detail** opens `/skills/:slug`, fetching `GET /api/curated-skills/:slugOrId`, rendering full harness/category/featured badges, CLI install command copy, **Copy SKILL.md**, **Download SKILL.md**, `EntryContentPreview`, and `PromptPlayground` when `{{variables}}` are present.

### UC-12: Entry Comments
- **Actors**: Guest, User, Admin
- **Flow**:
  1. The entry detail page (`/entries/:id`) mounts `EntryComments`, which fetches `GET /api/entries/:id/comments`. Guests and users read comments on `PUBLIC` entries; `PRIVATE` entries return `403` unless the viewer is the author or an admin.
  2. Authenticated users type into the `Add a comment` textarea (client disables submit while blank) and submit `POST /api/entries/:id/comments` with `{ content }`. The backend trims content, enforces 1–2000 chars (`422` when blank/too long), persists the comment with `authorId = req.user.id`, and returns `201 { comment }`.
  3. The new comment is appended optimistically to the list; loading, empty ("No comments yet."), and error states are rendered accessibly. Unauthenticated visitors see a **Sign in** link instead of the form.

## 4. Input Validation Rules (Frontend & Backend Parity)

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

## 5. UI State Matrix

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
