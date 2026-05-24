# Sprint 5 — Browse, search & listing detail

**Status:** Complete
**Layers:** L1, L3, L5a  
**Design refs:** featureset §8 · architecture Flow 1, 4

## Scope

### In

- `/browse` — grid, filters, sort, text search
- `/listings/[id]` — public detail (UUID; slug not globally unique yet)
- `/tags/[tag]` — tag-filtered browse
- `/category/[slug]` — category browse
- `react-markdown` descriptions
- `search_vector` text index updated on publish/save
- Only `published` listings visible

### Out

- Search autocomplete (Growth)
- Preview gallery images (needs preview uploads)

## Tests

- Unit: search param parsing, search vector builder
- Unit: filter logic excludes unpublished
