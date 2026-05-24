# tdsite

TouchDesigner file marketplace — buy and sell `.tox`, `.toe`, and project bundles.

## Documentation

| Doc | Purpose |
|---|---|
| [featureset.md](./featureset.md) | Product requirements |
| [architecture.md](./architecture.md) | System design, flows, stack |
| [development-cycle.md](./development-cycle.md) | Sprint order, test/ship cycle |

## Quick start (Sprint 0)

```bash
cp .env.example .env
docker compose up -d
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) · Health: [http://localhost:3000/api/health](http://localhost:3000/api/health)

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build (standalone) |
| `npm test` | Vitest unit + integration |
| `npm run test:e2e` | Playwright E2E (starts dev server) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run docs:routes` | List app routes |
| `docker compose up -d` | Postgres, Redis, MinIO, ClamAV |

## Stack

Next.js 15 · React 19 · TypeScript · Tailwind · Drizzle (S1) · Neon · R2 · Redis · Inngest · Stripe

## Current sprint

**S0 — Foundation** (complete when `docker compose up` + `npm test` are green)
