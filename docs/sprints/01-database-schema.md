# Sprint 1 — Database schema & infrastructure libs

**Status:** In progress  
**Layers:** L5a, L3  
**Design refs:** [architecture.md](../../architecture.md) Database schema · [featureset.md](../../featureset.md) Entity model, Categories §5

## Scope

### In

- Drizzle schema for all MVP tables (users through refunds)
- Migrations via drizzle-kit
- `lib/db.ts` — postgres.js + Drizzle client
- Expand `lib/env.ts` — strict mode in production
- Category seed (10 MVP categories from featureset §5)
- shadcn/ui init (`components/ui/button`, `lib/utils.ts`)

### Out

- Auth logic (S2)
- Listing services (S3)

## Test scenarios

- Env rejects empty `DATABASE_URL` in production
- Migrations apply on Postgres
- Unique username (case-insensitive) enforced
- FK: listing requires valid seller_id

## Dependencies

Sprint 0 complete.
