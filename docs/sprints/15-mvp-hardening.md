# MVP launch checklist

Use before tagging `stable/v1.0.0`.

## Core flows

- [ ] Register, login, password reset
- [ ] Create listing, upload file, publish (free and paid with Stripe Connect)
- [ ] Browse, search, listing detail
- [ ] Add to cart, Stripe checkout, webhook fulfillment
- [ ] Free cart checkout and free listing download
- [ ] Library re-download via purchase endpoint
- [ ] Seller Connect onboarding

## Ops

- [ ] `docker compose up -d` — Postgres, Redis, MinIO healthy
- [ ] `npm test` and `npm run build` green
- [ ] Stripe webhook forwarding in staging
- [ ] Sentry DSN configured (optional)
- [ ] Admin user promoted (`role = admin`)

## Legal

- [ ] Terms, Privacy, Refund, DMCA pages reviewed by counsel
