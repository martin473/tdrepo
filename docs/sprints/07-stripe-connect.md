# Sprint 7 — Stripe Connect seller onboarding

**Status:** Complete  
**Layers:** L3, L5a, L6a  
**Design refs:** featureset §7 · architecture Flow 7

## Scope

### In

- Stripe Connect Express onboarding (`/dashboard/selling`, `/dashboard/selling/onboard`)
- `seller_accounts` persistence + payout status sync via `account.updated` webhook
- Gate paid listing create/update/publish on `payout_status=active`
- Dashboard “Start selling” entry point

### Out

- Checkout & transfers (S8)
- PayPal onboarding (S10)
