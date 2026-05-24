# Sprint 8 — Stripe checkout & webhooks

**Status:** Complete

- Checkout session creation, free $0 path, order/line items
- Webhook `checkout.session.completed` → purchases, grants, transfers (15% fee)
- Idempotency via `payment_events`
- Cart checkout action, success/cancel pages
