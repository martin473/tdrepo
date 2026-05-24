# tdsite Architecture

> System design companion to [featureset.md](./featureset.md)  
> Last updated: 2026-05-23

---

## Design goals

1. **Scalable** — horizontal scale on Fly.io; files on R2; Postgres on Neon; no file bytes through the app server
2. **Easy to modify** — modular monolith: change one module without rewriting others
3. **Industry-standard libraries** — documented, free-tier-friendly, large communities
4. **Clear boundaries** — client vs server vs jobs vs external services are explicit

---

## Locked stack summary

| Layer | Technology |
|---|---|
| Client UI | React 19, Next.js 15 App Router, Tailwind, shadcn/ui |
| Server | Next.js Route Handlers + Server Actions (standalone Docker on Fly.io) |
| ORM / DB | Drizzle + Neon Postgres |
| Cache | Upstash Redis (sessions, cart, rate limits) |
| Files | Cloudflare R2 (presigned direct upload/download) |
| Jobs | Inngest |
| Auth | Auth.js v5 |
| Payments | Stripe Connect (MVP), PayPal Commerce (phase 2) |
| Email | Resend or Postmark |

---

## System layers (multidimensional map)

Every request hits one or more of these layers. Use this as the top-level navigation for flowcharts below.

```mermaid
flowchart TB
  subgraph client [L1 Client Browser]
    Pages[Next.js Pages RSC]
    ClientComp[Client Components]
    Uppy[Uppy Upload Widget]
  end

  subgraph edge [L2 Edge Cloudflare]
    DNS[DNS]
    CDN[CDN cached assets]
    WAF[WAF optional]
  end

  subgraph app [L3 App Server Fly.io]
    RSC[React Server Components]
    SA[Server Actions]
    API[Route Handlers API]
    Modules[Domain Modules]
  end

  subgraph jobs [L4 Background Inngest]
    ValidateJob[validate-upload]
    ScanJob[scan-file]
    EmailJob[send-email]
    WebhookJob[process-webhook]
  end

  subgraph data [L5 Data Stores]
    Neon[(Neon Postgres)]
    Redis[(Upstash Redis)]
    R2[(Cloudflare R2)]
  end

  subgraph external [L6 External APIs]
    Stripe[Stripe Connect]
    PayPal[PayPal Commerce]
    Email[Resend Postmark]
    Sentry[Sentry]
  end

  client --> edge
  edge --> app
  app --> data
  app --> external
  app --> jobs
  jobs --> data
  jobs --> external
  client -->|"presigned upload/download"| R2
  external -->|"webhooks"| API
  jobs -->|"HTTP invoke"| API
```

### Layer responsibilities

| Layer | Runs | Does | Does NOT |
|---|---|---|---|
| **L1 Client** | Browser | UI, forms, Uppy uploads to R2, cart interactions | Direct DB access, secrets, payment logic |
| **L2 Edge** | Cloudflare | DNS, CDN for previews/static, TLS | Business logic |
| **L3 App** | Fly.io Docker | Auth, validation, presigned URL minting, SSR, webhooks | Stream multi-GB files |
| **L4 Jobs** | Inngest → Fly | AV scan, zip validation, async email, webhook retries | Serve HTTP pages |
| **L5 Data** | Managed | Persist users, listings, orders, grants; cache cart/sessions | Execute code |
| **L6 External** | Stripe, etc. | Payments, email delivery | Store listing metadata |

---

## Request router (which flowchart applies?)

```mermaid
flowchart TD
  Request[Incoming request] --> Static{Static asset or preview image?}
  Static -->|yes| CDN[Cloudflare CDN from R2 public bucket]
  Static -->|no| App[Fly.io Next.js app]

  App --> Type{Request type?}
  Type -->|Page GET| PageFlow[Flow: SSR Page Load]
  Type -->|Server Action| ActionFlow[Flow: Server Action]
  Type -->|API Route| APIType{API path?}

  APIType -->|/api/auth/*| AuthFlow[Flow: Authentication]
  APIType -->|/api/uploads/*| UploadFlow[Flow: File Upload]
  APIType -->|/api/downloads/*| DownloadFlow[Flow: File Download]
  APIType -->|/api/webhooks/stripe| WebhookFlow[Flow: Stripe Webhook]
  APIType -->|/api/inngest| JobFlow[Flow: Inngest Jobs]

  ActionFlow --> Domain{Domain module?}
  Domain --> Cart[commerce/cart]
  Domain --> Checkout[commerce/checkout]
  Domain --> Listing[listings/*]
  Domain --> Seller[payments/seller-onboarding]
```

---

## Standard library catalog (free / industry default)

Use these instead of custom implementations. All are MIT or Apache licensed unless noted.

### Client (browser)

| Concern | Library | Why |
|---|---|---|
| UI components | [shadcn/ui](https://ui.shadcn.com/) | Copy-paste Radix primitives; full control, no lock-in |
| Styling | [Tailwind CSS](https://tailwindcss.com/) | Utility-first; standard with shadcn |
| Forms | [react-hook-form](https://react-hook-form.com/) + [zod](https://zod.dev/) | Validation shared with server via `@/lib/schemas` |
| File upload | [@uppy/core](https://uppy.io/) + [@uppy/aws-s3](https://uppy.io/docs/aws-s3/) | Multipart/resumable direct-to-R2; battle-tested |
| Client fetch cache | [TanStack Query](https://tanstack.com/query) | Cart count, optimistic updates (optional MVP+) |
| Icons | [lucide-react](https://lucide.dev/) | shadcn default |
| Markdown (descriptions) | [react-markdown](https://github.com/remarkjs/react-markdown) | Listing detail render |

### Server (Next.js app)

| Concern | Library | Why |
|---|---|---|
| Framework | [Next.js 15](https://nextjs.org/) | SSR, App Router, standalone deploy |
| Auth | [Auth.js v5](https://authjs.dev/) | OAuth + credentials; Next.js adapter |
| ORM | [Drizzle ORM](https://orm.drizzle.team/) | Lightweight, type-safe, SQL-like |
| Migrations | [drizzle-kit](https://orm.drizzle.team/kit-docs/overview) | Schema migrations |
| Postgres driver | [@neondatabase/serverless](https://neon.tech/docs/serverless/serverless-driver) | Neon HTTP + pooled connections |
| Validation | [zod](https://zod.dev/) | Shared schemas client ↔ server |
| R2 / S3 | [@aws-sdk/client-s3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/) + [@aws-sdk/s3-request-presigner](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/modules/_aws_sdk_s3_request_presigner.html) | R2 is S3-compatible |
| Multipart (server-side) | [@aws-sdk/lib-storage](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/modules/_aws_sdk_lib_storage.html) | If server initiates uploads |
| Payments | [stripe](https://github.com/stripe/stripe-node) | Official Stripe Connect SDK |
| PayPal (phase 2) | [@paypal/checkout-server-sdk](https://github.com/paypal/Checkout-NodeJS-SDK) | Official SDK |
| Redis | [@upstash/redis](https://github.com/upstash/upstash-redis) | Serverless Redis client |
| Rate limiting | [@upstash/ratelimit](https://github.com/upstash/ratelimit) | IP + user limits |
| Email | [resend](https://resend.com/) (3k/mo free) or [postmark](https://postmarkapp.com/) | Transactional email |
| Zip validation | [yauzl](https://github.com/thejoshwolfe/yauzl) | Stream zip entries without full extract |
| AV scan | [clamscan](https://www.npmjs.com/package/clamscan) | Talks to ClamAV daemon on Fly worker |
| Slugify | [@sindresorhus/slugify](https://github.com/sindresorhus/slugify) | Listing URLs |
| Errors | [@sentry/nextjs](https://docs.sentry.io/platforms/javascript/guides/nextjs/) | Free tier monitoring |

### Background jobs

| Concern | Library | Why |
|---|---|---|
| Job orchestration | [Inngest](https://www.inngest.com/) | Free tier; HTTP callbacks to Next.js; retries built-in |
| Same domain libs | stripe, drizzle, aws-sdk, yauzl, clamscan | Reuse server modules from jobs |

### Dev / CI (free)

| Concern | Tool |
|---|---|
| Local stack | Docker Compose (Postgres, Redis, MinIO, ClamAV) |
| Lint / format | ESLint, Prettier (Next.js defaults) |
| CI | GitHub Actions |
| Deploy | Fly.io CLI |

---

## Codebase structure (modular monolith)

Each module owns its domain logic. **Modules talk through typed service functions, not direct cross-module DB hacks.**

```
tdsite/
├── app/                          # L1/L3 — Next.js routes only (thin)
│   ├── (public)/                 # browse, listing detail, shop
│   ├── (auth)/                   # login, register
│   ├── (dashboard)/              # seller dashboard
│   ├── (commerce)/               # cart, checkout, library, orders
│   ├── admin/
│   └── api/
│       ├── auth/[...nextauth]/
│       ├── uploads/
│       ├── downloads/
│       ├── webhooks/stripe/
│       └── inngest/
│
├── components/                   # L1 — shared UI (shadcn)
│   ├── ui/                       # shadcn primitives
│   └── ...                       # ListingCard, UploadForm, etc.
│
├── modules/                      # L3 — business logic (thick)
│   ├── auth/
│   │   ├── auth.config.ts        # Auth.js config
│   │   ├── service.ts            # register, reset password
│   │   └── schemas.ts            # zod
│   ├── listings/
│   │   ├── service.ts            # CRUD, publish, search queries
│   │   ├── repository.ts         # Drizzle queries only
│   │   └── schemas.ts
│   ├── uploads/
│   │   ├── presign.ts            # R2 presigned URLs
│   │   ├── validate-zip.ts       # zip structure rules
│   │   └── service.ts
│   ├── commerce/
│   │   ├── cart.service.ts       # Redis cart
│   │   ├── checkout.service.ts
│   │   └── order.service.ts
│   ├── payments/
│   │   ├── stripe.client.ts
│   │   ├── stripe.connect.ts     # seller onboarding, transfers
│   │   ├── stripe.checkout.ts
│   │   └── webhook.handler.ts
│   ├── downloads/
│   │   ├── grant.service.ts
│   │   └── presign-download.ts
│   ├── search/
│   │   └── query.ts              # Postgres FTS + filters
│   └── admin/
│       └── service.ts
│
├── jobs/                         # L4 — Inngest function definitions
│   ├── validate-upload.ts
│   ├── scan-file.ts
│   ├── send-email.ts
│   └── process-stripe-event.ts
│
├── db/
│   ├── schema/                   # Drizzle table definitions
│   ├── migrations/
│   └── index.ts                  # db client export
│
├── lib/                          # Shared infra (no business logic)
│   ├── redis.ts
│   ├── r2.ts
│   ├── email.ts
│   ├── inngest.ts
│   └── env.ts                    # typed env vars (zod)
│
└── types/                        # Shared TypeScript types
```

### Module boundary rules

1. **`app/` routes are thin** — parse input, call `modules/*/service`, return response
2. **`modules/*/repository.ts`** — only place that imports `db` for that domain
3. **`lib/`** — infrastructure clients only (R2, Redis, Stripe); no listing/order logic
4. **`jobs/`** — call the same `modules/*/service` functions as Server Actions (no duplicated business logic)
5. **`components/`** — no direct DB or Stripe calls; use Server Actions or API routes

### How to add a new feature (example: coupons)

1. Add schema in `db/schema/`
2. Add `modules/commerce/coupon.service.ts`
3. Add zod schema in `modules/commerce/schemas.ts`
4. Add Server Action in `app/(commerce)/`
5. Add UI in `components/`
6. If async: add `jobs/apply-coupon.ts` in Inngest
7. **Do not** modify uploads, auth, or downloads modules unless needed

---

## Integration matrix (who talks to whom)

| Module | Postgres | Redis | R2 | Inngest | Stripe | Email |
|---|---|---|---|---|---|---|
| auth | ✓ | ✓ session | | | | ✓ reset |
| listings | ✓ | | ✓ previews | ✓ validate | | |
| uploads | ✓ | | ✓ | ✓ | | |
| commerce/cart | | ✓ | | | | |
| commerce/checkout | ✓ | ✓ | | | ✓ | |
| payments | ✓ | | | ✓ webhook | ✓ | |
| downloads | ✓ | | ✓ presign | | | |
| search | ✓ | | | | | |
| admin | ✓ | | | | | |

---

## Flow 1: SSR page load (browse / listing detail)

**Trigger:** `GET /browse`, `GET /listings/[slug]`

```mermaid
sequenceDiagram
  participant Browser
  participant CDN as Cloudflare CDN
  participant Fly as Fly.io Next.js
  participant PG as Neon Postgres

  Browser->>CDN: GET /browse
  CDN->>Fly: cache miss → origin
  Fly->>PG: search.listings query FTS + filters
  PG-->>Fly: listing rows
  Fly-->>Browser: HTML RSC stream + hydrated client components
  Browser->>CDN: GET preview images
  CDN-->>Browser: cached thumbnails from R2
```

| Step | Layer | Library / module |
|---|---|---|
| Route | L3 | `app/(public)/browse/page.tsx` |
| Query | L3 | `modules/search/query.ts` → Drizzle |
| Render | L1 | React Server Components |
| Images | L2 | Cloudflare CDN → R2 public preview bucket |

**Client vs server:** Page shell and listing data are server-rendered. Filter interactions call Server Actions (`modules/search/query.ts`).

---

## Flow 2: Authentication

**Trigger:** login, register, OAuth callback, password reset

```mermaid
sequenceDiagram
  participant Browser
  participant Fly as Next.js Auth.js
  participant Redis as Upstash Redis
  participant PG as Neon Postgres
  participant OAuth as Google GitHub

  Browser->>Fly: POST /api/auth/signin
  alt OAuth
    Fly->>OAuth: authorization code + PKCE
    OAuth-->>Fly: tokens + profile
  else Email password
    Fly->>PG: verify credentials bcrypt
  end
  Fly->>Redis: store session
  Fly-->>Browser: Set session cookie HttpOnly
```

| Step | Layer | Library / module |
|---|---|---|
| Config | L3 | `modules/auth/auth.config.ts` — Auth.js |
| Password hash | L3 | `bcrypt` or `@node-rs/bcrypt` |
| Session store | L5 | `@auth/upstash-redis-adapter` |
| User records | L5 | `modules/auth/repository.ts` → Drizzle |
| Rate limit | L3 | `@upstash/ratelimit` on login route |

**Client vs server:** Login form is client component; all credential checks on server only.

---

## Flow 3: File upload (seller)

**Trigger:** seller uploads `.tox`, `.toe`, or `.zip` bundle

```mermaid
sequenceDiagram
  participant Browser
  participant Fly as Next.js
  participant R2 as Cloudflare R2
  participant Inngest
  participant Job as validate-upload job
  participant PG as Neon Postgres

  Browser->>Fly: POST /api/uploads/init
  Fly->>Fly: auth + listing ownership + size limits
  Fly->>R2: CreateMultipartUpload + presign parts
  Fly-->>Browser: presigned URLs + uploadId

  Browser->>R2: PUT parts direct multipart
  R2-->>Browser: 200 per part

  Browser->>Fly: POST /api/uploads/complete
  Fly->>R2: CompleteMultipartUpload
  Fly->>PG: listing_files status=pending_scan
  Fly->>Inngest: emit upload/completed
  Fly-->>Browser: 202 processing

  Inngest->>Job: validate-upload
  Job->>R2: stream object
  Job->>Job: yauzl zip check README tox present
  Job->>Job: clamscan AV
  alt pass
    Job->>PG: status=ready
  else fail
    Job->>PG: status=quarantined listing=pending_review
  end
```

| Step | Layer | Library / module |
|---|---|---|
| Upload UI | L1 | `@uppy/core` + `@uppy/aws-s3` |
| Presign | L3 | `modules/uploads/presign.ts` — AWS SDK |
| Complete | L3 | `modules/uploads/service.ts` |
| Zip rules | L4 | `modules/uploads/validate-zip.ts` — yauzl |
| AV scan | L4 | `jobs/scan-file.ts` — clamscan |
| Orchestration | L4 | Inngest |

**Client vs server:** File bytes never touch Fly.io. Server only mints URLs and records metadata.

---

## Flow 4: Browse, search, filter

**Trigger:** search box, filter sidebar, tag click

```mermaid
flowchart LR
  subgraph client [Client]
    SearchUI[SearchBar FilterPanel]
  end

  subgraph server [Server Action]
    SA[searchListings action]
    Query[modules/search/query.ts]
  end

  subgraph db [Neon Postgres]
    FTS[tsvector FTS]
    Idx[B-tree filters price category os]
  end

  SearchUI -->|debounced input| SA
  SA --> Query
  Query --> FTS
  Query --> Idx
  Query -->|rows| SearchUI
```

| Concern | Implementation |
|---|---|
| Full-text | Postgres `to_tsvector` + `plainto_tsquery` on title + description |
| Tags | `listing_tags` join + GIN index |
| Filters | Drizzle `where` on price, category, os, td_version |
| Sort | `orderBy` relevance / newest / price |
| Scale path | Swap `modules/search/query.ts` to Meilisearch at >50k listings |

---

## Flow 5: Cart and checkout (Stripe)

**Trigger:** add to cart → checkout → pay

```mermaid
sequenceDiagram
  participant Browser
  participant Fly as Next.js
  participant Redis as Upstash
  participant PG as Neon Postgres
  participant Stripe

  Browser->>Fly: Server Action addToCart
  Fly->>Redis: HSET cart:sessionId items
  Fly-->>Browser: updated cart count

  Browser->>Fly: POST checkout/create
  Fly->>Redis: GET cart items
  Fly->>PG: verify listings published + prices
  Fly->>Stripe: checkout.sessions.create line_items
  Fly->>PG: order status=pending_payment
  Fly-->>Browser: redirect Stripe Checkout URL

  Browser->>Stripe: payment UI hosted
  Stripe-->>Browser: redirect success URL

  Stripe->>Fly: webhook checkout.session.completed
  Fly->>PG: idempotency check payment_events
  Fly->>PG: purchases + download_grants
  loop each seller line item
    Fly->>Stripe: transfers.create 85percent to seller
  end
  Fly->>Fly: Inngest send purchase email
```

| Step | Layer | Library / module |
|---|---|---|
| Cart | L5 Redis | `modules/commerce/cart.service.ts` |
| Checkout | L3 | `modules/payments/stripe.checkout.ts` |
| Webhook | L3 | `app/api/webhooks/stripe/route.ts` |
| Transfers | L3 | `modules/payments/stripe.connect.ts` |
| Free $0 | L3 | Skip Stripe; `checkout.service.ts` creates grants directly |

**Client vs server:** Stripe Checkout is hosted by Stripe (PCI scope minimized). No card data touches our servers.

---

## Flow 6: File download (buyer)

**Trigger:** library re-download, post-purchase, free listing

```mermaid
sequenceDiagram
  participant Browser
  participant Fly as Next.js
  participant PG as Neon Postgres
  participant R2 as Cloudflare R2

  Browser->>Fly: GET /api/downloads/[token]
  Fly->>PG: validate download_grant + purchase active
  alt invalid or revoked
    Fly-->>Browser: 403
  else valid
    Fly->>R2: presign GetObject 15min TTL
    Fly-->>Browser: 302 redirect presigned URL
    Browser->>R2: GET file direct
    R2-->>Browser: file stream
  end
```

| Step | Layer | Module |
|---|---|---|
| Auth check | L3 | `modules/downloads/grant.service.ts` |
| Presign | L3 | `modules/downloads/presign-download.ts` |
| Audit | L5 | increment download_count in Postgres |

---

## Flow 7: Seller Stripe Connect onboarding

**Trigger:** seller sets price > $0 for first time

```mermaid
sequenceDiagram
  participant Browser
  participant Fly as Next.js
  participant PG as Neon Postgres
  participant Stripe

  Browser->>Fly: GET /dashboard/selling/onboard
  Fly->>Stripe: accounts.create type=express
  Fly->>Stripe: accountLinks.create onboarding
  Fly-->>Browser: redirect Stripe hosted onboarding

  Browser->>Stripe: complete KYC
  Stripe->>Fly: webhook account.updated
  Fly->>PG: seller_accounts payout_status=active
  Fly-->>Browser: redirect dashboard success
```

---

## Flow 8: Background jobs (Inngest hub)

All async work flows through Inngest to keep the app server responsive.

```mermaid
flowchart TB
  subgraph triggers [Event triggers]
    E1[upload/completed]
    E2[stripe/event.received]
    E3[email/send.requested]
    E4[listing/version.updated]
  end

  subgraph inngest [Inngest Cloud free tier]
    Router[Event router retries]
  end

  subgraph handlers [jobs/ on Fly via /api/inngest]
    H1[validate-upload]
    H2[scan-file]
    H3[process-stripe-event]
    H4[send-email]
    H5[notify-buyers]
  end

  E1 --> Router --> H1 --> H2
  E2 --> Router --> H3
  E3 --> Router --> H4
  E4 --> Router --> H5
```

---

## Database schema (Drizzle)

Core tables — see [featureset.md](./featureset.md) entity model for business rules.

```sql
-- Simplified reference; implement via db/schema/*.ts

users (id, email, username, password_hash, role, email_verified_at, created_at)
accounts (id, user_id, provider, provider_account_id)          -- Auth.js OAuth
seller_accounts (user_id, stripe_account_id, payout_status)

categories (id, slug, name)
listings (id, seller_id, slug, title, description, price_cents, status,
          category_id, td_version, visibility, search_vector, created_at)
listing_files (id, listing_id, r2_key, filename, size_bytes, version,
               scan_status, is_primary)
listing_previews (id, listing_id, type, r2_key, embed_url, sort_order)
system_requirements (listing_id, os[], ram_min, gpu, cpu, externals[])
tags (id, slug, name)
listing_tags (listing_id, tag_id)

carts — stored in Redis, not Postgres (key: cart:{userId|sessionId})
cart_items — Redis hash fields

orders (id, buyer_id, guest_email, status, total_cents,
        stripe_checkout_session_id, created_at)
order_line_items (id, order_id, listing_id, seller_id,
                  price_cents, platform_fee_cents, status)
purchases (id, buyer_id, listing_id, order_line_item_id, price_paid_cents)
download_grants (id, purchase_id, token_hash, status, revoked_at)

payment_events (id, provider, event_id, processed_at)         -- idempotency
refunds (id, order_line_item_id, amount_cents, stripe_refund_id)
```

### Search index

```sql
-- Generated column or trigger maintaining search_vector
CREATE INDEX listings_fts_idx ON listings USING GIN (search_vector);
CREATE INDEX listings_price_idx ON listings (price_cents) WHERE status = 'published';
CREATE INDEX listings_category_idx ON listings (category_id) WHERE status = 'published';
```

---

## Deployment architecture

```mermaid
flowchart TB
  subgraph prod [Production]
    GH[GitHub Actions CI]
    FlyWeb[Fly.io app: tdsite-web x2]
    FlyWorker[Fly.io process: clamav sidecar]
    Neon[(Neon Postgres prod)]
    R2Prod[R2 bucket tdsite-prod]
    RedisProd[Upstash Redis prod]
  end

  subgraph staging [Staging]
    FlyStg[Fly.io tdsite-staging]
    NeonBranch[Neon branch staging]
    R2Stg[R2 tdsite-staging]
  end

  GH -->|deploy| FlyWeb
  GH -->|deploy| FlyStg
  FlyWeb --> Neon
  FlyWeb --> RedisProd
  FlyWeb --> R2Prod
  FlyWeb --> FlyWorker
```

| Environment | Fly app | Postgres | R2 bucket |
|---|---|---|---|
| Local | `docker compose up` | Postgres 16 container | MinIO |
| Staging | `tdsite-staging` | Neon branch | `tdsite-staging` |
| Production | `tdsite-web` (2 machines) | Neon prod | `tdsite-prod` |

---

## Scalability path (without rewrites)

| Bottleneck | Symptom | Change | Modules affected |
|---|---|---|---|
| App CPU | Slow SSR | Add Fly.io machines | deploy config only |
| Postgres reads | Slow browse | Neon read replica; read from replica in `search/query.ts` | `lib/db.ts`, search module |
| Postgres writes | Checkout contention | Connection pooling (Neon pooler already) | `lib/db.ts` |
| Search quality | Poor relevance at 50k+ listings | Add Meilisearch; swap `search/query.ts` implementation | search module only |
| File storage | TB+ stored | R2 scales automatically | none |
| Download bandwidth | High R2 request count | Cloudflare CDN in front of R2 public previews | edge config |
| Job throughput | AV scan backlog | Increase Inngest concurrency; add Fly worker machines | jobs/ only |
| Payments | Stripe webhook delays | Inngest retry + idempotency already handles | payments module |

**Key principle:** modules + service interfaces stay stable; swap infrastructure behind `lib/` and `repository.ts` files.

---

## Security boundaries (quick reference)

| Data | Where it lives | Never |
|---|---|---|
| Stripe secret key | Fly.io env | Client bundle |
| R2 secret key | Fly.io env | Client bundle |
| Session cookie | HttpOnly Secure SameSite | localStorage |
| Download grant token | Postgres hash | URL without auth check |
| Password | bcrypt hash in Postgres | Plaintext log |
| Presigned URL | Short TTL 15min | Permanent public file URL |

---

## Cost estimate (Bundle A locked)

| Stage | Monthly est. |
|---|---|
| MVP (<1k users, <100 GB) | $20–50 |
| Growth (10k users, ~1 TB) | $80–150 |
| Target (100k users, ~5 TB stored) | $250–400 |

Dominant cost lever: **R2 zero egress** on buyer downloads.

---

## Document map

| Question | See |
|---|---|
| What features to build? | [featureset.md](./featureset.md) |
| Which flow applies? | Request router diagram above |
| What code to touch? | Codebase structure + module boundary rules |
| Which library to use? | Standard library catalog |
| How does upload work? | Flow 3 |
| How does checkout work? | Flow 5 |
| How to add a feature? | Module boundary rules + scalability path |

---

## Document history

| Date | Change |
|---|---|
| 2026-05-23 | Initial architecture: layers, flows, libraries, schema, deployment |
