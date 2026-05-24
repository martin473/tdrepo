# Sprint 6 — Cart

**Status:** Complete  
**Layers:** L1, L3, L5b  
**Design refs:** featureset §9 · architecture modules/commerce

## Scope

### In

- Redis cart (`cart:user:{id}` / `cart:session:{id}`)
- Guest cart cookie (7-day TTL)
- Add/remove items, `/cart` page, header count
- Multi-seller line items in one cart
- Merge guest → user cart on login
- Revalidate cart (drop unpublished listings)

### Out

- Checkout (S8)
- Buy now shortcut (S8)
