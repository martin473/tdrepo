# Sprint 0 — Foundation & test harness

**Status:** Complete (verify with `docker compose up -d` for full health integration)
**Layers:** CI, local Docker, repo scaffold  
**Design refs:** [architecture.md](../../architecture.md) → Codebase structure, Deployment

## Scope

### In

- Next.js 15 App Router scaffold (`output: "standalone"`)
- Modular monolith folder structure per architecture
- Docker Compose: Postgres 16, Redis 7, MinIO, ClamAV
- `GET /api/health` — Postgres, Redis, storage connectivity
- Vitest (unit + integration) + Playwright E2E
- GitHub Actions CI skeleton
- ESLint + Prettier

### Out

- Drizzle schema (Sprint 1)
- Auth, listings, commerce (S2+)

## Modules / files

| Area | Paths |
|---|---|
| App shell | `app/layout.tsx`, `app/(public)/` |
| Health API | `app/api/health/route.ts`, `lib/health.ts`, `lib/env.ts` |
| Infra | `docker-compose.yml`, `.env.example` |
| Tests | `tests/unit/`, `tests/integration/`, `tests/e2e/` |
| CI | `.github/workflows/ci.yml` |

## Test scenarios

- [x] Unit: `aggregateHealth` ok / degraded / error
- [x] Integration: all three services reachable via Docker
- [x] E2E: home page loads; `/api/health` returns 200 + `status: ok`

## Exit criteria

```bash
docker compose up -d
npm install
npm test
npm run dev   # manual smoke
```

## Dependencies

None — first sprint.
