# Job Application Copilot (personal, compliant)

Production-minded, **human-in-the-loop** “Job Application Copilot” for personal use.

## Non-negotiable safety/compliance
- **No auto-submit**: any irreversible action (especially **Submit**) must require explicit user approval and is recorded in `audit_logs`.
- **No CAPTCHA bypass**, credential stuffing, or site-rule evasion.
- Prefer **official APIs/RSS** or **user-provided links**. If a source is prohibited for automation, assisted actions are blocked by policy.

## Tech stack
- **Backend**: NestJS (`apps/api`)
- **Frontend**: Next.js (`apps/web`)
- **DB**: Postgres
- **Queue**: BullMQ + Redis (`apps/worker`, `apps/browser-worker`)
- **Browser automation (assisted)**: Playwright (`apps/browser-worker`)
- **Fixtures**: Mock career site (`apps/mock-career-site`)

## Repo layout
- `apps/api`: REST API (auth, sources/policies, jobs import, matching, assets placeholders, applications, sessions, audit)
- `apps/worker`: BullMQ processors (ingest/enrich/match/assets; MVP stubs + match implementation)
- `apps/browser-worker`: Playwright assisted session runner + adapter interface + policy guard
- `apps/mock-career-site`: local fixture HTML form to test assisted flows compliantly
- `apps/e2e`: Playwright tests against the mock site fixture
- `packages/shared`: shared zod schemas/types
- `packages/ai`: AI abstraction + OpenAI adapter (strict JSON-mode)
- `packages/storage`: storage abstraction (MVP stubbed; bytes not persisted yet)
- `packages/db`: SQL migrations + migration runner

## Prereqs
- Node.js **18.13+** (current repo is compatible with 18.13; some newer tooling requires higher Node)
- Docker Desktop (Postgres + Redis via `docker compose`)

## Local setup
1. Copy env:

```bash
cp .env.example .env
```

2. Start Postgres + Redis (Docker must be running):

```bash
docker compose up -d
```

3. Install dependencies:

```bash
npm install
```

4. Run DB migrations:

```bash
npm -w @jac/db run migrate
```

5. Start services (in separate terminals):

```bash
# API
npm -w @jac/api run dev

# Worker
npm -w @jac/worker run dev

# Browser worker (Playwright)
npm -w @jac/browser-worker run dev

# Web
npm -w @jac/web run dev

# Mock fixture site
npm -w @jac/mock-career-site run dev
```

## Quick smoke flow (MVP)
1. Open web UI:
   - `http://localhost:3000` → “Get started” → Register + Login
2. Import a job link from the dashboard (manual link import).
3. Create a profile via API:
   - `POST /profiles` (see `packages/shared/src/schemas/profile.ts` for shape)
4. Compute match:
   - `POST /jobs/:id/match`
5. Generate placeholder assets:
   - `POST /jobs/:id/assets/generate`
6. Create application and start session:
   - `POST /applications` → `POST /applications/:id/sessions`

## Policy guard model
Policies live in `source_policies` and are enforced before any browser action:
- `assisted_mode`: `ALLOWED_PREFILL` | `DISCOVERY_ONLY` | `PROHIBITED`
- `submission_mode`: `OFFICIAL_API_ONLY` | `MANUAL_ONLY` | `PROHIBITED`

Playwright runner always pauses for human approval checkpoints (and always requires `APPROVE_SUBMIT` before submission).

## Adding a new site adapter (compliant assisted flows)
1. Add an adapter implementing `SiteAdapter`:
   - `apps/browser-worker/src/adapters/adapter.ts`
2. Register it in:
   - `apps/browser-worker/src/main.ts`
3. Add/adjust a `job_sources` + `source_policies` row so the policy guard can allow or block actions.

## Tests
- Unit (Jest):
  - `npm -w @jac/api test`
- E2E (Playwright):
  - Start the mock site: `npm -w @jac/mock-career-site run dev`
  - Then: `npm -w @jac/e2e test`

## Production-readiness checklist (local-first)
- Secrets only in env vars; never commit `.env`.
- Enforce policy guard decisions for every browser action.
- Ensure every approval is written to `audit_logs` with timestamp and method.
- Add rate limiting + concurrency limits per source and per domain.
- Add retries/backoff for all queue jobs (BullMQ `attempts` + `backoff`).
- Store uploaded/generated documents via `@jac/storage` (local/S3) with versioning + rollback.
- Harden selectors in adapters; prefer stable attributes; capture screenshots on errors.
- Implement error reporting hook (Sentry/etc) and metrics endpoint.

## Notes / known gaps in the MVP
- Next.js is pinned to a Node-18.13-compatible version; **upgrade Node** to use a newer patched Next.js.
- Document bytes are not stored yet (DB metadata only); storage driver is scaffolded for later.
- Assisted sessions currently pause at the first “prefill approval” checkpoint; resume/continue is the next milestone.

