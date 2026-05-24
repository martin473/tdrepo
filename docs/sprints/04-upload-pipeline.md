# Sprint 4 — File upload pipeline

**Status:** Complete
**Layers:** L1, L3, L4, L5c  
**Design refs:** featureset upload + zip verification · architecture Flow 3

## Scope

### In

- `POST /api/uploads/init` — auth, ownership, presigned multipart URLs
- `POST /api/uploads/complete` — finalize upload, enqueue processing
- Zip validation (README, one `.tox`/`.toe`, no disallowed types)
- AV scan via ClamAV (skip gracefully in dev when unavailable)
- `listing_files` wiring + publish requires `scanStatus=clean`
- Uppy upload widget on listing edit page

### Out

- Preview media uploads (S5/S12)
- tus protocol (multipart S3 sufficient for MVP)

## Test scenarios

- Unit: zip rules pass/fail cases
- Unit: single `.tox` bypasses zip rules
- Integration: init rejects non-owner (when DB up)
