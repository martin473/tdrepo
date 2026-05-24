# tdsite Development Cycle & Sprint Roadmap

> How we build, test, ship, and roll back — across all architecture layers  
> Companion docs: [featureset.md](./featureset.md) · [architecture.md](./architecture.md)  
> Last updated: 2026-05-24

---

## Document map

| Doc | Purpose |
|---|---|
| [featureset.md](./featureset.md) | **What** to build (requirements) |
| [architecture.md](./architecture.md) | **How** it's structured (layers, flows, libraries) |
| **This doc** | **When** and **in what order**, plus test/ship cycle and devtools |

---

## Development cycle (every sprint / feature)

Each piece of work follows the same loop. No code merges without passing the full regression suite.

```mermaid
flowchart TD
  A[1. Design] --> B[2. Write tests]
  B --> C[3. Implement code]
  C --> D{Tests pass locally?}
  D -->|no| C
  D -->|yes| E[4. Deploy to test environment]
  E --> F{Tests pass on test server?}
  F -->|no| C
  F -->|yes| G[5. Merge to main]
  G --> H[6. CI + smoke on main]
  H --> I{Breaking changes?}
  I -->|yes| J[Revert to last stable]
  J --> K[Post-mortem + fix forward in new branch]
  I -->|no| L[Tag stable / next sprint]
```

### Step 1 — Design

Before writing tests or code:

1. Read the relevant **featureset** section (acceptance criteria)
2. Read the relevant **architecture** flow (which layers, which modules)
3. Write a **sprint design note** (short markdown in `docs/sprints/NN-name.md`):
   - Scope in / out
   - Modules and files touched
   - API contracts (inputs/outputs)
   - Test scenarios (bulleted)
   - Dependencies on other sprints

**Design is done when:** another developer (or agent) could implement from the sprint note alone.

### Step 2 — Write tests first

| Test type | Tool | Scope |
|---|---|---|
| Unit | **Vitest** | `modules/*`, `lib/*`, pure functions, zod schemas |
| Integration | **Vitest** + test DB | repositories, services with Postgres/Redis (Docker) |
| API | **Vitest** + `next/test` or supertest | Route handlers, webhooks (mocked Stripe) |
| E2E | **Playwright** | Critical user paths (browse, upload, checkout, download) |
| Regression | **Full Vitest + Playwright suite** | Every sprint adds tests; **never delete** passing regression tests without explicit deprecation |

**Rules:**

- New feature → new tests in `tests/` mirroring `modules/` structure
- Every bug fix → add a regression test that would have caught it
- Run `npm test` before every commit
- Stripe/PayPal: use **stripe-mock** / Stripe test mode; never hit live APIs in CI

### Step 3 — Implement & iterate

- Code lives in the module named in architecture.md
- Routes in `app/` stay thin
- Iterate until **all tests pass** locally (`npm test`, `npm run lint`, `npm run typecheck`)

### Step 4 — Test environment

| Environment | Infrastructure | Purpose |
|---|---|---|
| **Local** | `docker compose up` (Postgres, Redis, MinIO, ClamAV) | Dev + unit/integration tests |
| **Staging** | Fly.io `tdsite-staging` + Neon branch + R2 staging bucket | Pre-merge validation, E2E against real-ish stack |
| **Production** | Fly.io `tdsite-web` + Neon prod + R2 prod | Live site |

**Staging gate:** deploy branch to staging → run E2E suite → manual smoke checklist → then merge to main.

### Step 5 — Merge to main

- PR required; CI must pass (lint, typecheck, unit, integration, E2E smoke)
- Squash or merge commit per team preference
- Update `docs/sprints/CHANGELOG.md` with sprint ID and what shipped

### Step 6 — Breaking change protocol

**Breaking change** = any of:

- CI fails on main after merge
- E2E smoke fails on staging/production
- Migration breaks existing data
- API contract change without version bump

**Response:**

1. **Revert** main to last stable tag (`git revert` or reset to `stable/*` tag)
2. Document failure in sprint post-mortem
3. Fix on a new branch; re-enter cycle from Step 2

**Stable tags:** after each successful sprint merge, tag `stable/v0.N.0` on main.

---

## Architecture layers & platforms (build surface)

Work spans these **dimensions**. Each sprint tag which layers it touches.

| ID | Layer / platform | Repo location | Hosted on |
|---|---|---|---|
| L1 | Client UI | `app/`, `components/` | Browser |
| L3 | App server | `app/api/`, Server Actions, `modules/` | Fly.io |
| L4 | Background jobs | `jobs/`, `app/api/inngest/` | Inngest → Fly.io |
| L5a | Postgres | `db/schema/`, migrations | Neon |
| L5b | Redis | `lib/redis.ts`, cart/session | Upstash |
| L5c | Object storage | `lib/r2.ts`, `modules/uploads/` | Cloudflare R2 |
| L6a | Stripe | `modules/payments/` | Stripe Connect |
| L6b | PayPal | `modules/payments/` (phase 2) | PayPal Commerce |
| L6c | Email | `lib/email.ts`, `jobs/send-email.ts` | Resend |
| L2 | Edge/CDN | Cloudflare DNS, preview CDN | Cloudflare |
| CI | Pipeline | `.github/workflows/` | GitHub Actions |

---

## Master library registry

**Rule:** prefer libraries already in this list before adding new ones. If adding new, update this table in the same PR.

### Core (installed at scaffold)

| Library | Used for |
|---|---|
| next, react, react-dom | Framework |
| typescript | Language |
| tailwindcss, @tailwindcss/postcss | Styling |
| drizzle-orm, drizzle-kit | ORM + migrations |
| postgres, @neondatabase/serverless | DB drivers |
| next-auth, @auth/upstash-redis-adapter | Auth.js + Redis sessions |
| @upstash/redis, @upstash/ratelimit | Cache, cart, rate limits |
| @aws-sdk/client-s3, s3-request-presigner, lib-storage | R2 |
| stripe | Payments |
| zod | Validation (shared client/server) |
| inngest | Background jobs |
| resend | Email |
| yauzl | Zip validation |
| bcryptjs | Password hashing |
| react-hook-form, @hookform/resolvers | Forms |
| lucide-react, clsx, tailwind-merge, cva | UI utilities |

### Added during sprints (planned)

| Library | Sprint | Used for |
|---|---|---|
| vitest, @vitest/coverage-v8 | S0 | Unit/integration tests |
| @testing-library/react | S0 | Component tests |
| playwright, @playwright/test | S0 | E2E |
| stripe-mock or @stripe/stripe-mock | S8 | Stripe tests |
| @uppy/core, @uppy/aws-s3, @uppy/react | S4 | Client uploads |
| @sentry/nextjs | S14 | Error monitoring |
| react-markdown | S5 | Listing descriptions |
| shadcn/ui (components) | S1 | UI primitives |
| @paypal/checkout-server-sdk | S10 | PayPal |
| clamscan | S4 | AV scan job |

---

## Sprint roadmap (build order)

Order respects **dependencies**: infra → auth → data → listings → files → discovery → commerce → payments → delivery → polish.

Each sprint lists: **ID**, **name**, **layers**, **design refs**, **key deliverables**, **tests required**, **libraries**.

---

### Sprint 0 — Foundation & test harness

| | |
|---|---|
| **Layers** | CI, local Docker, repo scaffold |
| **Design refs** | architecture.md → Codebase structure, Deployment |
| **Deliverables** | Next.js 15 scaffold, `docker-compose.yml`, `.env.example`, Vitest + Playwright config, GitHub Actions CI skeleton, ESLint/Prettier, folder structure per architecture |
| **Tests** | Smoke test: app boots, health route returns 200 |
| **Libraries** | vitest, playwright, eslint-config-next |

**Exit criteria:** `docker compose up` → `npm run dev` → `npm test` all green.

---

### Sprint 1 — Database schema & infrastructure libs

| | |
|---|---|
| **Layers** | L5a, L3 |
| **Design refs** | architecture.md → Database schema; featureset → entity model |
| **Deliverables** | Drizzle schema (users, listings, commerce, tags, categories), migrations, `lib/env.ts`, `lib/db.ts`, seed categories, shadcn/ui init |
| **Tests** | Migration applies cleanly; schema constraints (unique username, FK); env validation rejects missing vars |
| **Libraries** | drizzle-orm, drizzle-kit, shadcn/ui |

---

### Sprint 2 — Authentication

| | |
|---|---|
| **Layers** | L1, L3, L5a, L5b |
| **Design refs** | featureset §1–2; architecture Flow 2 |
| **Deliverables** | Auth.js config, register/login/OAuth (Google, GitHub), password reset tokens, rate limiting on login, session in Redis, `/login` `/register` pages |
| **Tests** | Unit: password policy, token expiry; integration: register → verify → login; regression: lockout after N failures |
| **Libraries** | next-auth, @auth/upstash-redis-adapter, bcryptjs, @upstash/ratelimit |

---

### Sprint 3 — Listings core (no file upload yet)

| | |
|---|---|
| **Layers** | L1, L3, L5a |
| **Design refs** | featureset §4, §5, §6; architecture modules/listings |
| **Deliverables** | Listing CRUD service/repository, draft/publish states, TD metadata fields, tags, categories, seller dashboard list view, create/edit form (no binary upload) |
| **Tests** | CRUD; publish gate; slug uniqueness; tag limit 13; price min $1 for paid |
| **Libraries** | zod, @sindresorhus/slugify, react-hook-form |

---

### Sprint 4 — File upload pipeline

| | |
|---|---|
| **Layers** | L1, L3, L4, L5c |
| **Design refs** | featureset upload + zip verification; architecture Flow 3 |
| **Deliverables** | R2 presign init/complete API, Uppy upload UI, zip validation job, AV scan job (ClamAV), listing_files table wiring, quarantine state |
| **Tests** | Unit: zip rules (README, one tox, no exe); integration: presign → mock upload → job marks ready; E2E: upload small fixture file |
| **Libraries** | @uppy/core, @uppy/aws-s3, @aws-sdk/*, yauzl, inngest, clamscan |

---

### Sprint 5 — Browse, search & listing detail

| | |
|---|---|
| **Layers** | L1, L3, L5a |
| **Design refs** | featureset §8; architecture Flow 1, 4 |
| **Deliverables** | `/browse`, `/listings/[slug]`, Postgres FTS, filters (price, OS, category, tags), sort, tag pages, preview gallery, react-markdown descriptions |
| **Tests** | Search returns by title/tag; filters combine; unpublished excluded; E2E browse → detail |
| **Libraries** | react-markdown, drizzle FTS |

---

### Sprint 6 — Cart

| | |
|---|---|
| **Layers** | L1, L3, L5b |
| **Design refs** | featureset §9 cart; architecture modules/commerce |
| **Deliverables** | Redis cart service, add/remove/persist, guest session cart, `/cart` page, cart count in header |
| **Tests** | Unit: cart math multi-seller; session merge on login; edge: unpublished item removed at checkout |
| **Libraries** | @upstash/redis (already) |

---

### Sprint 7 — Stripe Connect seller onboarding

| | |
|---|---|
| **Layers** | L3, L5a, L6a |
| **Design refs** | featureset §7; architecture Flow 7 |
| **Deliverables** | seller_accounts table, Connect Express onboarding flow, gate paid listings on payout_status, dashboard “Start selling” |
| **Tests** | Integration: mock Stripe account.created webhook → status active; cannot publish paid without Connect |
| **Libraries** | stripe |

---

### Sprint 8 — Stripe checkout & webhooks

| | |
|---|---|
| **Layers** | L1, L3, L4, L5a, L6a |
| **Design refs** | featureset §9–11; architecture Flow 5 |
| **Deliverables** | Checkout session, multi-seller line items, webhook handler, transfers (15% platform fee), orders/purchases/download_grants, idempotency log, free $0 checkout path |
| **Tests** | Integration: stripe-mock checkout.session.completed → grants created → transfers called; regression: duplicate webhook ignored |
| **Libraries** | stripe, stripe-mock, inngest |

---

### Sprint 9 — Downloads, library & orders

| | |
|---|---|
| **Layers** | L1, L3, L5a, L5c |
| **Design refs** | featureset §10; architecture Flow 6 |
| **Deliverables** | Download grant validation, presigned GET redirect, `/library`, `/orders`, free download flow, post-purchase access rules |
| **Tests** | Grant active/revoked; expired presign; buyer retains access after unpublish; E2E purchase → download |
| **Libraries** | @aws-sdk/s3-request-presigner |

---

### Sprint 10 — PayPal Commerce

| | |
|---|---|
| **Layers** | L3, L6b |
| **Design refs** | featureset §11; architecture payments |
| **Deliverables** | PayPal checkout option, seller onboarding, webhook, split payments |
| **Tests** | Sandbox payment → grant; parallel with Stripe regression suite |
| **Libraries** | @paypal/checkout-server-sdk |

---

### Sprint 11 — Email notifications

| | |
|---|---|
| **Layers** | L4, L6c |
| **Design refs** | featureset §13 |
| **Deliverables** | Resend integration, welcome/verify/reset/purchase/sale templates, Inngest send-email job |
| **Tests** | Integration: trigger job → mock Resend called with correct template |
| **Libraries** | resend, inngest |

---

### Sprint 12 — Profiles & shop pages

| | |
|---|---|
| **Layers** | L1, L3 |
| **Design refs** | featureset §3 |
| **Deliverables** | `/u/[username]`, `/shop/[username]`, avatar upload (R2 previews bucket), seller stats |
| **Tests** | Public profile renders listings; shop shows published only |
| **Libraries** | (existing) |

---

### Sprint 13 — Admin

| | |
|---|---|
| **Layers** | L1, L3 |
| **Design refs** | featureset §16 |
| **Deliverables** | `/admin` role gate, user ban, listing force-unpublish, basic metrics |
| **Tests** | Non-admin blocked; admin actions audit logged |
| **Libraries** | (existing) |

---

### Sprint 14 — Legal, marketing & observability

| | |
|---|---|
| **Layers** | L1, L2, L6 Sentry |
| **Design refs** | featureset §14–15 |
| **Deliverables** | Landing, FAQ, pricing/fees, ToS/Privacy/Refund/DMCA pages, Sentry, health endpoint, Better Stack uptime |
| **Tests** | E2E: legal pages load; health check returns DB/Redis status |
| **Libraries** | @sentry/nextjs |

---

### Sprint 15 — MVP hardening & production launch

| | |
|---|---|
| **Layers** | All |
| **Design refs** | featureset MVP Scope Summary |
| **Deliverables** | Full E2E suite pass on staging, load smoke test, pen-test checklist, production deploy, `stable/v1.0.0` tag |
| **Tests** | Full regression; manual MVP checklist from featureset |
| **Libraries** | (existing) |

---

### Post-MVP sprints (Growth backlog)

| Sprint | Feature | featureset ref |
|---|---|---|
| G1 | Reviews & ratings | §12 |
| G2 | Coupons | §9 Growth |
| G3 | Pay-what-you-want | §4 Growth |
| G4 | Content moderation queue | §12, §16 |
| G5 | Collections & featured | §8 Growth |
| G6 | 2FA | §1 Growth |
| G7 | Meilisearch | architecture scalability |
| G8 | Embed widget | Out of scope → post-MVP |

---

## Per-sprint checklist (copy into each `docs/sprints/NN.md`)

```markdown
## Sprint N — [Name]

### Design
- [ ] featureset section: 
- [ ] architecture flow: 
- [ ] Layers touched: 
- [ ] Out of scope: 

### Tests (write first)
- [ ] Unit: 
- [ ] Integration: 
- [ ] E2E: 
- [ ] Regression added to CI: 

### Implementation
- [ ] Module: 
- [ ] Routes: 
- [ ] Migrations: 

### Verify
- [ ] npm run lint
- [ ] npm run typecheck
- [ ] npm test
- [ ] Staging deploy + E2E
- [ ] Merge to main
- [ ] Tag stable if green
```

---

## DevTools & helper tooling

Tools to support multi-agent development, debugging, and ops. Implement across Sprints 0–1 unless noted.

### 1. Multi-agent file scoping (Cursor)

**Goal:** agents that only edit tests OR only edit production code in specific modules.

| File | Purpose |
|---|---|
| [`.cursor/rules/tdsite-core.mdc`](.cursor/rules/tdsite-core.mdc) | Global: read featureset + architecture first; module boundaries |
| `.cursor/rules/agent-tests.mdc` | Scope: `tests/**` only; may read `modules/**`; no edit `app/**` |
| `.cursor/rules/agent-module-*.mdc` | Per-module: e.g. `modules/payments/**` + `tests/payments/**` |
| [`AGENTS.md`](AGENTS.md) | Human + agent onboarding: doc map, cycle, current sprint |

**Cursor parallel agents:** launch one agent per module with rule file attached; parent agent runs `npm test` after merges.

### 2. Codebase search & context

| Tool | Purpose |
|---|---|
| **Cursor codebase search** | Semantic + text search (built-in) |
| [`docs/ARCHITECTURE-MAP.md`](docs/ARCHITECTURE-MAP.md) | One-page module → file → flow index (generated from architecture.md) |
| `npm run docs:routes` | Script: print all routes + owning module (Sprint 0) |
| `npm run docs:deps` | Script: module dependency graph via madge (Sprint 0) |

### 3. Architecture understanding

| Tool | Purpose |
|---|---|
| [architecture.md](./architecture.md) | Layer diagrams, flows 1–8 |
| `docs/sprints/CHANGELOG.md` | What shipped when |
| Drizzle Studio | `npm run db:studio` — inspect schema |
| Inngest Dev Server | Local job debugging |

### 4. Quick find & debug

| Tool | Command |
|---|---|
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests | `npm test` |
| E2E | `npm run test:e2e` |
| Logs (local) | `docker compose logs -f` |
| Logs (staging) | `fly logs -a tdsite-staging` |
| Stripe webhooks local | `stripe listen --forward-to localhost:3000/api/webhooks/stripe` |
| Redis CLI | `docker compose exec redis redis-cli` |

### 5. Security & health

| Tool | Purpose |
|---|---|
| `GET /api/health` | DB + Redis + R2 connectivity (Sprint 0) |
| `@upstash/ratelimit` | API abuse protection |
| `npm audit` | Dependency vulnerabilities (CI weekly) |
| Sentry | Runtime errors (Sprint 14) |
| OWASP ZAP or nuke | Staging security scan pre-launch (Sprint 15) |
| GitHub Dependabot | Automated dependency PRs |

### 6. CI pipeline (GitHub Actions)

```yaml
# .github/workflows/ci.yml — target shape
on: [push, pull_request]
jobs:
  lint:       eslint + tsc
  unit:       vitest + coverage
  integration: vitest + docker compose services
  e2e:        playwright (on PR to main)
  deploy-staging: on merge to main → Fly staging → smoke E2E
```

### 7. Future devtools (backlog)

| Tool | Sprint |
|---|---|
| Custom Cursor skill: `tdsite-sprint` | Reads current sprint doc, runs test loop |
| Admin “feature flags” panel | G4 |
| Local seed script with fixture `.tox` samples | S4 |
| Visual regression (Playwright screenshots) | S15 |

---

## Test directory structure (mirrors modules)

```
tests/
├── unit/
│   ├── modules/auth/
│   ├── modules/listings/
│   ├── modules/uploads/
│   ├── modules/commerce/
│   ├── modules/payments/
│   └── modules/downloads/
├── integration/
│   ├── auth.test.ts
│   ├── listings.test.ts
│   ├── checkout.test.ts
│   └── webhooks.stripe.test.ts
├── e2e/
│   ├── browse.spec.ts
│   ├── auth.spec.ts
│   ├── upload.spec.ts
│   ├── checkout.spec.ts
│   └── download.spec.ts
├── fixtures/
│   ├── sample.tox
│   ├── valid-bundle.zip
│   └── invalid-bundle-no-readme.zip
└── helpers/
    ├── db.ts          # test database setup/teardown
    ├── redis.ts
    └── stripe.ts      # stripe-mock helpers
```

---

## Branch & release strategy

| Branch | Purpose |
|---|---|
| `main` | Always deployable; protected |
| `sprint/N-short-name` | Sprint work branch |
| `stable/v0.N.0` | Tags after successful sprint merge |

**PR rules:** 1 sprint = 1 PR preferred; must link sprint doc; CI green; 1 approval (or agent review + human sign-off).

---

## Current status

| Sprint | Status |
|---|---|
| S0 Foundation | **Complete** |
| S1 Database schema | **Complete** |
| S2 Authentication | **Complete** |
| S3 Listings core | **Complete** |
| S4 File upload | **Complete** |
| S5 Browse & search | **Complete** |
| S6 Cart | **Complete** |
| S7 Stripe Connect | **Complete** |
| S8 Checkout | **Complete** |
| S9 Downloads | **Complete** |
| S10 PayPal | **Complete** |
| S11 Email | **Complete** |
| S12 Profiles | **Complete** |
| S13 Admin | **Complete** |
| S14 Legal + Sentry | **Complete** |
| S15 MVP hardening | **Complete** |
| G1–G8 Growth | Backlog |

---

## Document history

| Date | Change |
|---|---|
| 2026-05-24 | Initial development cycle, sprint roadmap, devtools spec |
