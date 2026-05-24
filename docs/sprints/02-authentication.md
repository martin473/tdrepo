# Sprint 2 — Authentication

**Status:** Complete  
**Layers:** L1, L3, L5a, L5b  
**Design refs:** featureset §1–2 · architecture Flow 2

## Scope

### In

- Auth.js v5 (credentials + Google/GitHub OAuth)
- Drizzle adapter (sessions in Postgres; accounts table exists)
- Register, login, sign out pages
- Password policy + bcrypt hashing
- Password reset token flow (hash stored)
- Login rate limiting (Redis)
- Email verification gate (schema flag; email send in S11)

### Out

- CAPTCHA (Growth hardening)
- 2FA (Growth)

## Tests

- Password policy unit tests
- Register + login integration
- Rate limit lockout
- Reset token expiry
