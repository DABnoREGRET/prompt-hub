# ADR-005: OpenRouter Free-Only AI Provider & OWASP Top 10 Hardening Controls

## Status
Accepted

## Date
2026-11-29

## Context
Prompt Hub's AI Vault Assistant (`POST /api/ai/analyze`) needs live LLM capabilities without incurring unpredictable API billing, while defending against OWASP Top 10 (2021) and OWASP LLM Top 10 (2025) risks including SSRF (A10), prompt injection (LLM01), unbounded consumption (LLM10), weak JWT verification (A02/A08), and missing audit trails (A09).

## Decision
1. **OpenRouter Free-Only Routing (`server/src/services/ai.service.ts`)**:
   - Prefer OpenRouter (`https://openrouter.ai/api/v1/chat/completions`) when `OPENROUTER_API_KEY` is configured, strictly constrained by `isFreeOpenRouterModel` / `resolveFreeOpenRouterModel` so only `openrouter/free` or model IDs ending in `:free` are ever requested. Any paid model string is automatically coerced to `openrouter/free`.
   - Retain Google Gemini (`GEMINI_API_KEY`) as secondary fallback and the deterministic heuristic analyzer as guaranteed offline fallback.
   - Strip optional Markdown code fences (`extractJsonBlock`), accept `improvedContent: null`, and slice list lengths cleanly in `geminiOutputSchema` so diverse free models parse reliably.
2. **OWASP Top 10 Controls (`docs/OWASP_TOP_10.md`)**:
   - Pin JWT signing and verification to `HS256` (`server/src/utils/jwt.ts`) and fail fast in production if `JWT_SECRET` is weak (`assertProductionSecrets`).
   - Increase production `bcryptjs` cost to `12` rounds and equalize login timing with a dummy bcrypt compare when an email/username does not exist.
   - Enforce `isSafePublicHttpUrl` on user-submitted URLs and `assertAllowedOutboundUrl` (`['openrouter.ai', 'generativelanguage.googleapis.com']`) before outbound server fetches.
   - Isolate untrusted user content inside `<untrusted_content>` tags (LLM01), rate-limit `/api`, `/api/auth/*`, and `/api/ai/analyze` (LLM10), enforce strict CSP + `X-Frame-Options: DENY` + `Cache-Control: no-store` on sensitive routes, and emit redacted security audit events (`server/src/utils/securityLogger.ts`).

## Alternatives Considered
- **Unrestricted Paid LLM Models**: Rejected due to billing exposure on a public demo deployment.
- **Offline Heuristic Only**: Rejected because live LLM analysis provides substantially richer explanations and prompt/skill refinements when a free-tier key is available.

## Consequences
- Zero-cost live AI analysis works in production via `openrouter/free` with automatic fallback across free open-weights providers and deterministic offline fallback if rate-limited.
- Automated Vitest suites remain 100% deterministic and offline by gating external API keys when `NODE_ENV === 'test'`.
- All 10 OWASP categories have concrete server-side enforcement and automated regression tests (`server/tests/owasp-top10.test.ts`).
