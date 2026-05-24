# tdsite Feature Set

> TouchDesigner file marketplace — feature inventory with industry-standard defaults
> Last updated: 2026-05-23

---

## Platform Overview

**Mission:** A marketplace where TouchDesigner artists upload, sell, and share `.tox`, `.toe`, and related project files, and practitioners browse, purchase, and download them.

**Target users:**
- **Sellers** — TD artists, studios, and educators publishing components, templates, and full projects
- **Buyers** — TD practitioners, VJs, installation artists, and studios looking for reusable work
- **Admins** — platform operators moderating content and resolving disputes

**Business model (defaults):**
- Platform fee: **15%** per transaction
- Payment processing: passed through Stripe/PayPal standard rates (~2.9% + $0.30)
- No monthly subscription fee for sellers at MVP
- Sellers must connect a payout account before publishing **paid** listings

---

## Reference Platforms

| Platform | Model | Key patterns adopted |
|---|---|---|
| [Gumroad](https://gumroad.com/features) | Digital product marketplace | Upload-to-sell, pay-what-you-want, product versions, discover marketplace, analytics, license keys, MoR tax handling |
| [Etsy](https://help.etsy.com/hc/en-us/articles/115015627947) | Creative goods marketplace | Rich filters, tags, shop pages, multi-seller cart, guest checkout, coupons, reviews |
| [Thingiverse](https://www.thingiverse.com/) | Free file community | Tag search, collections, remix lineage, license selection, makes gallery, user portfolios |
| [ChopChopChop](https://chopchopchop.org/) | TD-specific marketplace | **Direct competitor.** Mostly **free** catalog; sellers keep 70% when paid (30% platform). PayPal payouts monthly, EUR checkout. See Seller Pricing Guidance. |
| [itch.io](https://itch.io/docs/creators/faq) | Indie digital sales | Pay-what-you-want, download keys/ownership, buyers retain access to future file updates |
| [Creative Market](https://www.creativemarket.com/) | Curated design marketplace | Seller approval, category pages, shop analytics, flexible licensing |
| [Sketchfab](https://sketchfab.com/search) | 3D asset browse + sell | Category browse, license filter, staff picks, collections |
| [TurboSquid](https://www.turbosquid.com/Search/3D-Models) | Professional 3D marketplace | Hierarchical categories, format/price filters, synonym search |
| [Payhip](https://payhip.com/) | Digital download storefront | Multi-file upload (5 GB), preview files, visibility states, embed checkout |
| [Sellfy](https://sellfy.com/) | Creator storefront | Branded shop, SEO, email marketing, discount codes |

---

## Architecture Decisions (Industry Defaults)

These resolve the gaps that block DB schema and payment design. All defaults follow common marketplace patterns; change before implementation if business rules differ.

| Decision | Default | Rationale |
|---|---|---|
| Multi-seller cart | **Yes — Etsy-style** | Industry standard for marketplaces; one checkout, platform splits payment per seller |
| Seller payout provider | **Stripe Connect Express** + **PayPal Commerce Platform** (both at MVP) | ChopChopChop uses PayPal-only payouts; offering both covers more sellers |
| Paid listing gate | Seller must connect Stripe Connect **or** PayPal Commerce before first paid publish | Prevents orphaned sales with no payout destination |
| Max file size | **Gumroad model** — 16 GB/file (paid), 250 MB total (free) | Matches proven Gumroad limits |
| Free listing gate | Any verified account can publish free listings without payout setup | Lowers barrier to community growth (Thingiverse/itch.io pattern) |
| Post-purchase access | **Permanent library access**; buyers retain download rights after seller unpublishes | itch.io/Gumroad standard — purchase grants perpetual ownership |
| File updates | **Buyers auto-receive new versions** uploaded to same listing | itch.io ownership model; reduces support burden |
| Platform fee | **15%** deducted at payout | Confirmed; ChopChopChop charges 30% |
| Payout schedule | Weekly rolling (Stripe Connect default) | Industry standard for new marketplaces |
| Currency | USD only at MVP | Simplifies tax and ledger |
| File storage | Object storage (S3/R2) + CDN for previews | Standard for digital goods platforms |
| Search engine | PostgreSQL full-text at MVP; Meilisearch/Elasticsearch at Scale | Postgres FTS sufficient until >50k listings |

---

## Role Model

| Role | Capabilities |
|---|---|
| **Guest** | Browse, search, view listings, add to cart, checkout (guest), download free files |
| **Buyer** | All guest + purchase history, library, re-download, leave reviews (Growth), follow sellers (Growth) |
| **Seller** | All buyer + upload/edit listings, seller dashboard, analytics, connect payout account |
| **Moderator** | Review flagged content, approve/reject listings (if moderation enabled), suspend listings |
| **Admin** | Full platform access: users, payouts, disputes, featured content, config |

**Default:** Every registered user is both buyer and seller. No separate seller registration step — uploading a listing activates seller capabilities. Seller must connect payout account before publishing paid items.

---

## State Machines

### Listing States

```
draft → pending_review → published → unpublished → archived
                              ↓
                          removed (admin/DMCA)
```

| State | Visible in browse | Purchasable | Editable by seller |
|---|---|---|---|
| `draft` | No | No | Yes |
| `pending_review` | No | No | Limited (if moderation enabled) |
| `published` | Yes | Yes | Yes |
| `unpublished` | No | No | Yes |
| `archived` | No | No | Yes (can republish) |
| `removed` | No | No | No |

**Default at MVP:** Open publishing — listings go `draft → published` with no review queue. Moderation queue is Growth.

### Order States

```
cart → checkout → pending_payment → paid → completed
                        ↓              ↓
                    failed         refunded
                                       ↓
                                   disputed (chargeback)
```

| State | Buyer can download | Seller receives payout |
|---|---|---|
| `pending_payment` | No | No |
| `paid` | Yes | Pending (held until payout cycle) |
| `completed` | Yes | Included in next payout |
| `refunded` | No (access revoked) | Reversed |
| `disputed` | Suspended pending resolution | Held/frozen |

### Download Access States

```
active → revoked (refund/chargeback/admin action)
```

- Access tied to `Purchase` record, not listing visibility
- Revoking access does not delete the purchase record (audit trail retained)

---

## Feature Inventory

### 1. Authentication & Account Security

#### MVP

- [ ] **Email/password registration** — sign up with email, username, password
- [ ] **Email verification** — confirm email before full account access; unverified accounts can browse but not upload or purchase
- [ ] **OAuth sign-in** — Google and GitHub; authorization code flow with PKCE (RFC 9700)
- [ ] **Sign in / sign out** — session-based auth with secure HTTP-only cookies
- [ ] **Remember me** — extended session (30 days) with rotating refresh token
- [ ] **Password reset** — single-use, 1-hour expiry tokens stored as hashes; generic "if account exists" response to prevent enumeration (OWASP)
- [ ] **Password policy** — min 12 characters, uppercase + lowercase + number required; checked against common-password denylist
- [ ] **Password storage** — Argon2id or bcrypt hashing; never plaintext
- [ ] **Login rate limiting** — max 5 failed attempts per account per 15 min; temporary lockout 30 min
- [ ] **CAPTCHA** — after 3 failed login attempts (hCaptcha or Cloudflare Turnstile)
- [ ] **CSRF protection** — tokens on all state-changing forms
- [ ] **Input validation & sanitization** — server-side validation on all inputs; HTML escaped on output (XSS prevention)
- [ ] **Security headers** — HSTS, X-Frame-Options, Content-Security-Policy, X-Content-Type-Options
- [ ] **Session invalidation on password change** — all other sessions logged out

#### Growth

- [ ] **Two-factor authentication (TOTP)** — optional 2FA via authenticator app
- [ ] **OAuth-only accounts** — accounts created via OAuth with no password set
- [ ] **Login notification emails** — alert on new device/location login
- [ ] **Active sessions management** — view and revoke sessions from account settings
- [ ] **Account lock notification** — email when account is locked due to failed attempts

#### Scale

- [ ] **WebAuthn/passkeys** — passwordless authentication
- [ ] **Suspicious activity detection** — flag impossible travel, brute-force patterns
- [ ] **Admin impersonation** — support staff view-as-user (audit logged)

**Industry notes:** OWASP ASVS V2, RFC 9700 OAuth security, Mercado Libre auth guidelines. GitHub OAuth common for creative/dev audiences.

---

### 2. Account Management

#### MVP

- [ ] **Profile settings** — edit display name, username, avatar, bio
- [ ] **Change email** — requires verification of new email
- [ ] **Change password** — requires current password; invalidates other sessions
- [ ] **Delete account** — soft delete with 30-day grace period; GDPR-style data removal
- [ ] **Username uniqueness** — case-insensitive unique constraint; URL-safe slug

#### Growth

- [ ] **Data export** — download all account data (purchases, listings, profile) as JSON/CSV
- [ ] **Notification preferences** — email opt-in/out per notification type
- [ ] **Connected accounts** — link/unlink OAuth providers

---

### 3. User Profiles & Shop Pages

#### MVP

- [ ] **Public profile page** — `/u/{username}` with avatar, bio, join date
- [ ] **Seller shop page** — `/shop/{username}` listing all published projects
- [ ] **Buyer library** — `/library` with all purchased/downloaded files and re-download links
- [ ] **Buyer order history** — `/orders` with past orders, receipts, and re-download links

#### Growth

- [ ] **Profile cover image** — banner on shop page (Etsy pattern)
- [ ] **Social links** — website, Instagram, Twitter/X, YouTube
- [ ] **Shop policies** — refund policy, support contact per seller
- [ ] **Featured listing** — pin one listing to top of shop
- [ ] **Seller stats** — total sales count, member since (not revenue — privacy)
- [ ] **Follow sellers** — buyer follows seller; new listing notifications

#### Scale

- [ ] **Seller verification badge** — identity-verified sellers (Creative Market pattern)
- [ ] **Seller tiers** — based on sales volume or manual curation

**Industry notes:** Etsy shop pages, Gumroad profile sections, Thingiverse user portfolios.

---

### 4. File Upload & Listing Creation

TouchDesigner-specific listing fields are first-class, not optional metadata.

#### Accepted File Types

| Extension | Description | MVP |
|---|---|---|
| `.tox` | TouchDesigner component | Yes |
| `.toe` | TouchDesigner project | Yes |
| `.toxz` | Compressed component archive | Growth |
| `.zip` | Bundle (component + assets + readme) | Yes — required when listing includes external assets |

Validation: extension check + optional magic-byte/header validation. Reject executables (`.exe`, `.bat`, `.sh`, `.dmg`).

#### File Size Limits (Gumroad Model)

| Asset type | Paid listing (≥ $1.00) | Free listing ($0) |
|---|---|---|
| Primary file (`.tox`/`.toe`) | **16 GB** per file | **250 MB** total (all files combined) |
| Additional files (Growth) | 16 GB each | counts toward 250 MB total |
| Preview image | 10 MB | 10 MB |
| Preview video | 100 MB, or YouTube/Vimeo embed (preferred) | same |

- Multiple files per listing allowed on paid products (Gumroad pattern)
- **Download all** button shown only when total listing size < 500 MB (Gumroad UX)
- Resumable/chunked uploads required for files >50 MB (Gumroad struggles above ~1 GB without this)

#### MVP Listing Fields

- [ ] **Title** — required, 3–120 characters
- [ ] **Description** — required, rich text/markdown, min 50 characters
- [ ] **Tags** — required, 1–13 tags (Etsy limit), lowercase, alphanumeric + hyphens
- [ ] **Price** — required; `$0.00` (free) or minimum `$1.00` (itch.io minimum pattern)
- [ ] **Primary file** — required; `.tox` or `.toe` upload with progress indicator
- [ ] **Preview media** — required; at least one screenshot OR video embed URL
- [ ] **TouchDesigner version** — required; e.g. "2023.12000+" (semver range)
- [ ] **OS compatibility** — required; multi-select: Windows, macOS, Linux
- [ ] **RAM minimum** — required; select: 4 GB, 8 GB, 16 GB, 32 GB, 64 GB+
- [ ] **GPU / video card** — optional; free text (e.g. "NVIDIA GTX 1060 or better")
- [ ] **CPU** — optional; free text
- [ ] **External hardware** — optional; multi-select + free text: Kinect, Depth Camera, MIDI Controller, OSC Device, Webcam, Xbox Controller, Other
- [ ] **Category** — required; flat list at MVP (see Categories section)

#### Growth Listing Fields

- [ ] **Additional files** — readme, sample `.toe`, bonus assets
- [ ] **License type** — Personal, Commercial, Custom (Creative Market pattern)
- [ ] **License text** — custom license body for "Custom" selection
- [ ] **Pay-what-you-want** — minimum price + optional suggested price (Gumroad/itch.io)
- [ ] **Product variations/tiers** — e.g. Basic / Pro / Bundle with different files and prices (Gumroad versions)
- [ ] **Preview/demo file** — free downloadable lite version (Payhip pattern)
- [ ] **Changelog** — version notes visible on listing page
- [ ] **YouTube/Vimeo embed** — preferred over uploaded video for previews

#### Upload Workflow UX

- [ ] **Multi-step form** — Step 1: File & basics → Step 2: System requirements → Step 3: Preview & publish
- [ ] **Draft save** — auto-save draft every 30 seconds; explicit "Save draft" button
- [ ] **Visibility states** — draft (private), published (public), unlisted (direct link only)
- [ ] **Publish/unpublish toggle** — without deleting listing
- [ ] **Upload progress** — chunked/resumable upload for files >50 MB (tus protocol or S3 multipart)
- [ ] **File replacement** — seller can upload new version; existing buyers notified (Growth)

#### Upload Package & Verification (MVP)

ChopChopChop requires assets to work on a fresh machine; we adopt a **structured package** model rather than claiming automated bug-free verification (TouchDesigner cannot be run headlessly without a licensed install).

**Single-file listings:** upload `.tox` or `.toe` directly.

**Bundled listings:** upload a `.zip` containing:

| Required in zip | Purpose |
|---|---|
| Primary `.tox` or `.toe` | The asset |
| `README.txt` or `README.md` | Setup instructions, parameters, known issues |

| Optional in zip | Purpose |
|---|---|
| `preview/` folder | Screenshots referenced in README |
| `manifest.json` | Machine-readable metadata (TD version, OS, externals) for future automated checks |

**Automated checks at upload (MVP):**
- [ ] Zip integrity (not corrupted)
- [ ] Contains exactly one primary `.tox` or `.toe`
- [ ] Contains `README.txt` or `README.md`
- [ ] No disallowed file types inside zip (`.exe`, `.bat`, `.sh`, `.dmg`, etc.)
- [ ] Total uncompressed size within Gumroad limits
- [ ] Malware scan (ClamAV or cloud AV)

**Not automated at MVP:** running the `.tox` in TouchDesigner — requires TD license and GPU; deferred to optional manual review (Growth) or community reports.

**Submission guidelines (MVP):** publish public guidelines (adapted from ChopChopChop): asset must include README, state TD version and externals, include preview media, no broken dependencies on local file paths.

#### File Handling & Security

- [ ] **Malware scan** — ClamAV or cloud AV scan on upload (industry standard for file hosting)
- [ ] **Quarantine on scan failure** — listing held in `pending_review` until cleared
- [ ] **Signed download URLs** — time-limited (15 min) pre-signed S3/R2 URLs; no direct public bucket access
- [ ] **Download count tracking** — per purchase, not publicly visible
- [ ] **Hotlink prevention** — downloads require authenticated purchase check

**Industry notes:** Payhip multi-file upload, Gumroad product versions, Thingiverse file + photo workflow.

---

### 5. Categories (MVP Flat List)

Aligned with ChopChopChop categories where overlap exists; hierarchical categories deferred to Growth.

| Category | Examples |
|---|---|
| Audio Reactive | Audio analysis, waveform visuals |
| Generative Art | Procedural graphics, noise, particles |
| Interactive / Installation | Kinect, touch, sensor-driven |
| LED / Mapping | Projection mapping, DMX, LED control |
| UI / Control Panels | Custom UIs, remote control |
| Video / Compositing | Video processing, effects chains |
| GLSL / Shaders | Custom shaders, GPU effects |
| Utilities / Tools | File management, workflow helpers |
| Templates / Starters | Full project starters |
| Other | Catch-all |

---

## Seller Pricing Guidance

Suggested starting bands for sellers. **Not enforced** — sellers set their own price. ChopChopChop’s public catalog is almost entirely **free** (utilities with hundreds of downloads), so there is no strong TD-specific paid benchmark; these bands draw from Gumroad, itch.io, and Creative Market patterns.

### Platform rules

| Rule | Value |
|---|---|
| Minimum paid price | **$1.00 USD** |
| Free listings | **$0.00** — no payout account required |
| Platform fee | **15%** of sale price |
| Payment processing | ~**2.9% + $0.30** (Stripe/PayPal; varies by method) |
| Seller take-home (approx.) | **~82%** of list price on a $10 sale; **~85%** on a $50 sale |

**Example:** $20 listing → seller receives ~$16.12 after 15% platform fee and ~$2.88 processing.

### Suggested price bands by asset type

| Asset type | Examples | Suggested range (USD) | Notes |
|---|---|---|---|
| Simple utility `.tox` | CHOP helper, counter, file picker | **Free – $10** | ChopChopChop norm is free; charge only if polished + documented |
| Polished component | UberGui-style UI, audio reactive module, shader | **$5 – $30** | README, preview video, tested on stated TD version |
| Specialized / hardware | Kinect, DMX, MIDI, eye-tracker integration | **$15 – $50** | Niche audience; document externals clearly |
| Full project / template | Complete `.toe` starter, installation template | **$30 – $100+** | Higher price justified by scope and bundled assets |
| Tutorial / course | Video walkthrough + project files | **$20 – $200** | Growth — when course features ship |
| Bundle / tier | Basic + Pro versions, multiple `.tox` files | **$25 – $150** | Growth — product variations |

### Competitive context: ChopChopChop

| Factor | ChopChopChop | tdsite |
|---|---|---|
| Typical listing price | **Free** (dominant) | Free or paid — seller’s choice |
| Platform cut | 30% (seller keeps 70%) | **15%** |
| Paid market signal | Minimal visible paid catalog | Opportunity to define paid TD market |
| Popular free downloads | 200–1,100+ per utility | Free listings build audience; paid for premium work |

### UX (Growth)

- [ ] **Pricing suggestions** — show suggested band on upload form based on category + file type
- [ ] **Seller take-home calculator** — live preview of net earnings as seller types price

**Industry notes:** Gumroad pay-what-you-want (Growth), itch.io $0+ donations, Creative Market minimums by product type ($6–$19).

---

### 6. Seller Dashboard — My Projects

#### MVP

- [ ] **Project list** — all listings with status badge (draft/published/unlisted/archived)
- [ ] **Quick stats per listing** — views count, purchase count, revenue
- [ ] **Create new listing** — link to upload flow
- [ ] **Edit listing** — all fields editable; file replaceable
- [ ] **Delete listing** — soft delete → archived; existing buyer access preserved
- [ ] **Duplicate listing** — clone as new draft

#### Growth

- [ ] **Analytics dashboard** — views over time, conversion rate, revenue chart
- [ ] **Order history** — all sales with buyer (anonymized email), date, amount, status
- [ ] **Payout history** — past payouts with line items
- [ ] **Bulk actions** — publish/unpublish/archive multiple listings

---

### 7. Seller Onboarding & Payouts

#### MVP

- [ ] **Stripe Connect Express onboarding** — seller clicks "Start selling" → Stripe-hosted KYC flow
- [ ] **PayPal Commerce Platform onboarding** — alternative payout path; seller connects PayPal business account (ChopChopChop uses PayPal-only payouts)
- [ ] **Onboarding gate** — cannot set price > $0 without completed Stripe Connect **or** PayPal Commerce account
- [ ] **Free listings without payout** — verified account can publish $0 listings immediately
- [ ] **Payout dashboard** — view pending balance, next payout date, payout history (per connected provider)
- [ ] **Platform fee display** — show seller their take-home after 15% platform fee + processing
- [ ] **Weekly payout schedule** — automatic via Stripe Connect; monthly via PayPal (configurable)
- [ ] **Refund initiation** — seller can refund individual orders (Stripe/PayPal refund API)

#### Growth

- [ ] **Payout notifications** — email when payout deposited
- [ ] **Tax documents** — 1099-K generation for US sellers (Scale if MoR)

#### Scale

- [ ] **Merchant of Record** — platform handles VAT/GST/sales tax collection (Gumroad model)
- [ ] **Multi-currency payouts** — seller chooses payout currency

**Industry notes:** Stripe Connect Express is standard for marketplaces. Gumroad handles tax as MoR — defer to Scale.

---

### 8. Browse & Discovery

#### MVP

- [ ] **Browse page** — grid of listing cards: thumbnail, title, price, seller, tags
- [ ] **Full-text search** — query across title, description, tags, seller username
- [ ] **Search autocomplete** — suggest titles, tags, usernames as user types
- [ ] **Sort options** — relevance (default), newest, price low→high, price high→low
- [ ] **Filters** — price (free/paid/range), file type, OS, TD version, category, external hardware
- [ ] **Tag pages** — `/tags/{tag}` showing all listings with that tag
- [ ] **Listing detail page** — full description, preview gallery/video, system requirements panel, seller card, price, add to cart / buy now
- [ ] **Empty state** — helpful message when no results; suggest removing filters

#### Growth

- [ ] **Sort by popularity** — based on purchase count + views (weighted)
- [ ] **Featured / staff picks** — curated homepage section
- [ ] **Trending** — popular this week
- [ ] **Category pages** — `/category/{slug}` with subcategory support
- [ ] **Similar projects** — recommendations on detail page
- [ ] **Recently viewed** — session-based history
- [ ] **Collections** — curated or user-created groups of listings (Sketchfab/Thingiverse)
- [ ] **Advanced search** — boolean operators, exact phrase matching

#### Scale

- [ ] **Hierarchical categories** — TurboSquid Feature Graph-style taxonomy with synonyms
- [ ] **Search analytics** — track zero-result queries for catalog gaps
- [ ] **Personalized recommendations** — based on purchase/browse history

**Industry notes:** Etsy filter UX, TurboSquid category depth, Sketchfab staff picks, Thingiverse tag discovery.

---

### 9. Shopping Cart & Checkout

#### MVP

- [ ] **Add to cart** — from browse grid and detail page
- [ ] **Buy now** — skip cart, go directly to checkout for single item
- [ ] **Cart page** — list items with thumbnail, title, seller, price; remove items; subtotal
- [ ] **Multi-seller cart** — items from different sellers in one cart; checkout creates one order with per-seller line items (Etsy pattern)
- [ ] **Cart persistence** — saved for logged-in users across devices; session cookie for guests (7 days)
- [ ] **Guest checkout** — purchase without account; email required for receipt and download link
- [ ] **Account checkout** — pre-filled email, saved to purchase history
- [ ] **Order summary** — itemized list grouped by seller, subtotal, platform fees shown transparently, total
- [ ] **Payment methods** — Stripe (credit/debit, Apple Pay, Google Pay), PayPal
- [ ] **Terms acceptance** — checkbox: "I agree to Terms of Service and Refund Policy"
- [ ] **Order confirmation page** — order number, download links, receipt summary
- [ ] **Order confirmation email** — itemized receipt with download links (valid 72 hours) + link to library

#### Growth

- [ ] **Coupon/discount codes** — percentage or fixed amount; seller-created or platform-wide
- [ ] **Save for later** — move cart item to wishlist
- [ ] **Cart abandonment email** — reminder after 24 hours (if email known)
- [ ] **Post-checkout account creation** — guest prompted to create account to save purchase
- [ ] **Embed/purchase widget** — embed checkout on seller's external site (Gumroad/itch.io) — **post-MVP / future**

#### Edge Cases (Industry Standard Handling)

| Scenario | Behavior |
|---|---|
| Item price changes during checkout | Charge current price; show updated total before payment |
| Item unpublished during checkout | Block checkout; notify buyer item no longer available |
| Duplicate purchase | Warn "You already own this" ; allow re-download link instead |
| Free item ($0) | Skip payment; still create order record for library access |
| Payment fails | Order stays `pending_payment`; buyer can retry within 24 hours |
| Partial cart unavailable | Checkout available items; notify about removed items |
| Multi-seller refund | Refund individual line items independently |

**Industry notes:** Etsy guest checkout, Gumroad simple checkout, itch.io ownership on payment.

---

### 10. Post-Purchase & File Delivery

#### MVP

- [ ] **Immediate download** — download button on confirmation page after payment
- [ ] **Email download link** — link in receipt email (expires in 72 hours; library access permanent)
- [ ] **Buyer library** — all purchases at `/library` with re-download anytime
- [ ] **Signed download URLs** — 15-minute expiry per download request; generated on-demand
- [ ] **Purchase record** — immutable record: buyer, listing, price paid, date, seller
- [ ] **Download key** — unique per-purchase access token (itch.io pattern); revocable on refund
- [ ] **Free download flow** — $0 listings: click download → optional account prompt → file delivered

#### Post-Purchase Access Rules (Industry Defaults)

| Event | Buyer download access |
|---|---|
| Seller unpublishes listing | **Retained** — purchase grants perpetual access |
| Seller deletes/archives listing | **Retained** — file remains in storage for existing buyers |
| Seller updates file | **Auto-updated** — buyers download latest version |
| Seller account banned | **Retained** — platform maintains files for existing purchases |
| Refund issued | **Revoked** — download key deactivated |
| Chargeback | **Suspended** — pending admin review; revoked if chargeback upheld |
| Platform shuts down listing (DMCA) | **Retained for 90 days** — grace period for buyer to download; then revoked |

#### Growth

- [ ] **Download notifications** — email seller when their file is downloaded
- [ ] **Version history** — buyer can download specific past version
- [ ] **Download limit** — optional per-day download cap (anti-abuse): 10/day default

---

### 11. Payment Integration

#### MVP

- [ ] **Stripe Checkout** — hosted checkout page for PCI compliance
- [ ] **Stripe Connect Express** — seller onboarding, split payments, platform fee collection
- [ ] **PayPal** — buyer payment option via PayPal Checkout
- [ ] **Payment webhooks** — handle `checkout.session.completed`, `charge.refunded`, `charge.dispute.created`
- [ ] **Idempotent payment processing** — webhook deduplication; prevent double-grant of access
- [ ] **Platform fee deduction** — 15% held by platform via Connect application fee
- [ ] **Order ledger** — record: gross amount, platform fee, processing fee, seller net

#### Growth

- [ ] **Apple Pay / Google Pay** — via Stripe Payment Request Button
- [ ] **Saved payment methods** — Stripe Customer for returning buyers
- [ ] **Invoice/receipt PDF** — downloadable from order history

#### Scale

- [ ] **Sales tax / VAT** — automated calculation and remittance (MoR model)
- [ ] **Multi-currency** — display and charge in buyer's local currency
- [ ] **Subscription/membership** — recurring access to seller's catalog (Gumroad pattern)

**Industry notes:** Stripe Connect for marketplaces is the standard. Gumroad as MoR for tax — adopt at Scale.

---

### 12. Trust, Safety & Community

#### Growth

- [ ] **Reviews and ratings** — 1–5 stars + text review; one review per purchase (Etsy)
- [ ] **Report listing** — flag for copyright, malware, misleading description, spam
- [ ] **Report user** — flag seller/buyer behavior
- [ ] **DMCA takedown form** — structured submission with counter-notice process
- [ ] **Content moderation queue** — admin review reported/flagged listings
- [ ] **Comments / Q&A on listings** — pre-purchase questions (Thingiverse)
- [ ] **Makes gallery** — buyers submit photos/videos of project running in their setup (Thingiverse)

#### Scale

- [ ] **Seller verification** — identity check for trusted badge
- [ ] **Automated content scanning** — duplicate file detection, spam pattern matching
- [ ] **Remix/fork attribution** — link derivative work to original listing (Thingiverse)
- [ ] **Dispute resolution workflow** — buyer-seller-platform mediation

---

### 13. Notifications & Email

#### MVP

- [ ] **Transactional email provider** — SendGrid, Postmark, or AWS SES
- [ ] **Welcome email** — on registration with verify link
- [ ] **Email verification** — confirm email address
- [ ] **Password reset email** — with secure reset link
- [ ] **Purchase confirmation** — buyer receipt with download links
- [ ] **Sale notification** — seller notified of new purchase
- [ ] **Payout notification** — seller notified when payout processed (Growth)

#### Growth

- [ ] **New listing from followed seller** — digest or instant
- [ ] **Listing update notification** — buyers notified when seller uploads new version
- [ ] **Review notification** — seller notified of new review
- [ ] **Admin notifications** — flagged content, failed payments, chargebacks

---

### 14. Legal & Compliance

#### MVP (Required Before Launch)

- [ ] **Terms of Service** — platform rules, user obligations, limitation of liability
- [ ] **Privacy Policy** — data collected, cookies, third-party sharing (Stripe, analytics)
- [ ] **Seller Agreement** — commission terms, content ownership, payout conditions
- [ ] **Refund Policy** — default: 7-day refund window for digital goods; seller can opt into no-refund
- [ ] **Cookie consent banner** — GDPR/ePrivacy compliance for EU visitors
- [ ] **DMCA agent registration** — register with US Copyright Office; publish agent contact
- [ ] **DMCA takedown process** — form + workflow to remove infringing listings
- [ ] **Age requirement** — 16+ to create account (COPPA/GDPR safe default)
- [ ] **Acceptable Use Policy** — no malware, illegal content, stolen work
- [ ] **Copyright confirmation on upload** — seller checkbox: "I own or have rights to distribute this file"

#### Growth

- [ ] **GDPR data export** — self-service data download
- [ ] **GDPR right to deletion** — account deletion removes PII; anonymize purchase records
- [ ] **CCPA compliance** — "Do Not Sell" link for California residents
- [ ] **Counter-notice process** — DMCA counter-notification workflow

---

### 15. Static & Marketing Pages

#### MVP

- [ ] **Landing page** — hero, value proposition, featured listings, CTA to browse/sign up
- [ ] **How it works** — for buyers and sellers
- [ ] **Pricing/fees** — transparent fee breakdown (15% platform + processing) + link to seller pricing guidance
- [ ] **FAQ** — common questions about files, refunds, TD compatibility
- [ ] **Contact/support** — support email or form
- [ ] **404 page** — helpful navigation back to browse
- [ ] **500 error page** — graceful error with support contact

#### Growth

- [ ] **Blog/changelog** — platform updates, featured artist spotlights
- [ ] **Seller guide** — best practices for listing creation, pricing, previews

---

### 16. Admin & Platform Operations

#### MVP (minimal)

- [ ] **Admin dashboard** — key metrics: users, listings, revenue
- [ ] **User management** — search, view, ban/unban
- [ ] **Listing management** — search, view, force-unpublish, remove

#### Growth
- [ ] **Report queue** — review flagged listings and users
- [ ] **Featured content curation** — pick listings for homepage

#### Scale

- [ ] **Dispute management** — chargeback review, refund override
- [ ] **Platform analytics** — GMV, conversion funnel, retention, search analytics
- [ ] **Audit log** — all admin actions logged with timestamp and actor
- [ ] **Config management** — platform fee %, file size limits, feature flags

---

### 17. Non-Functional Requirements

#### Performance

| Metric | Target (MVP) |
|---|---|
| Page load (browse, detail) | < 2 seconds (P95) |
| Search results | < 500 ms (P95) |
| File upload initiation | < 1 second to start |
| Download link generation | < 2 seconds |
| Checkout completion | < 5 seconds (excluding payment provider) |
| Concurrent users | 500 simultaneous |
| Listings catalog | 10,000 listings without search degradation |

#### Availability

| Metric | Target |
|---|---|
| Uptime | 99.5% (MVP); 99.9% (Scale) |
| Planned maintenance window | Sundays 02:00–04:00 UTC |
| RTO (recovery time) | < 4 hours |
| RPO (recovery point) | < 1 hour (database backups) |

#### Scalability

- Horizontal scaling for web/API tier (stateless)
- Object storage scales independently (S3/R2)
- Database: single Postgres instance at MVP; read replicas at Growth
- Background job queue (Redis/SQS) for email, AV scan, payout processing
- CDN for all preview images and static assets

#### Security

- HTTPS everywhere (TLS 1.2+)
- Secrets in environment variables / secret manager (never in code)
- Database encryption at rest
- Regular dependency vulnerability scanning (Dependabot/Snyk)
- Penetration test before public launch
- Audit log for auth events and financial transactions

#### Accessibility

- WCAG 2.1 Level AA target
- Keyboard navigation for all interactive elements
- Alt text on all preview images
- Sufficient color contrast (4.5:1 minimum)
- Screen reader compatible forms with labels

#### Browser Support

- Chrome, Firefox, Safari, Edge — last 2 major versions
- Mobile responsive (iOS Safari, Chrome Android)
- No IE support

---

### 18. Technical Infrastructure

#### MVP Stack (Suggested — Not Prescriptive)

| Layer | Technology options |
|---|---|
| Frontend | Next.js / Remix / SvelteKit |
| Backend API | Same framework (full-stack) or separate (Fastify, Rails) |
| Database | PostgreSQL |
| File storage | Cloudflare R2 or AWS S3 |
| CDN | Cloudflare or CloudFront |
| Search | PostgreSQL full-text search |
| Email | Postmark or SendGrid |
| Payments | Stripe Connect + PayPal |
| AV scan | ClamAV (self-hosted) or cloud API |
| Hosting | Vercel/Railway/Fly.io (app) + managed Postgres |
| Background jobs | Inngest, BullMQ, or Sidekiq |

#### MVP Infrastructure Features

- [ ] **Object storage** — S3/R2 bucket for files; separate bucket for preview media
- [ ] **Signed URLs** — pre-signed download URLs; no public bucket access
- [ ] **CDN** — preview images served via CDN with cache headers
- [ ] **Database backups** — daily automated backups; 30-day retention
- [ ] **Background jobs** — email sending, AV scan, webhook processing, payout reconciliation
- [ ] **Rate limiting** — API rate limits per IP and per user (Cloudflare or middleware)
- [ ] **Logging** — structured JSON logs; request ID tracing
- [ ] **Error tracking** — Sentry or similar
- [ ] **Uptime monitoring** — external health check (Better Uptime, Pingdom)
- [ ] **Environment separation** — development, staging, production

#### Scale Infrastructure

- [ ] **Dedicated search** — Meilisearch or Elasticsearch
- [ ] **Read replicas** — Postgres read replicas for browse/search queries
- [ ] **Media processing** — auto-generate thumbnails from uploaded images; video transcoding
- [ ] **Multi-region** — CDN edge caching globally; optional multi-region storage
- [ ] **WAF** — Cloudflare WAF or AWS WAF

---

## Data Model (Entity Overview)

Core entities for architecture — not a full schema, but the relationships needed for system design.

```
User
 ├── Profile (username, bio, avatar)
 ├── SellerAccount (stripe_connect_id, payout_status)
 ├── Listing (many)
 │    ├── ListingFile (primary .tox/.toe)
 │    ├── PreviewMedia (images, video embeds)
 │    ├── SystemRequirements (os, ram, gpu, td_version, hardware)
 │    └── Tag (many-to-many)
 ├── Purchase (as buyer, many)
 └── Order (as buyer, many)
      └── OrderLineItem (listing, seller, price, status)

Cart
 └── CartItem (listing, user/session)

DownloadGrant (purchase_id, download_key, status, expires_at)
Payout (seller, amount, status, stripe_payout_id)
Review (buyer, listing, rating, text) [Growth]
Report (reporter, target_type, target_id, reason) [Growth]
```

---

## MVP Scope Summary

What ships in v1 — everything else is Growth or Scale.

| Area | In MVP |
|---|---|
| Auth (email + OAuth + reset + security) | Yes |
| Upload listing with TD metadata | Yes |
| Browse, search, filter, sort | Yes |
| Listing detail page | Yes |
| Cart + multi-seller checkout | Yes |
| Stripe + PayPal payment | Yes |
| Stripe Connect seller onboarding | Yes |
| File delivery + buyer library | Yes |
| Seller dashboard (my projects) | Yes |
| Public profiles + shop pages | Yes |
| Transactional email | Yes |
| Legal pages (ToS, Privacy, Refund, DMCA) | Yes |
| Admin: basic user/listing management | Yes |
| Reviews, comments, collections | No (Growth) |
| Coupons, pay-what-you-want | No (Growth) |
| Tax/VAT automation | No (Scale) |
| 2FA, WebAuthn | No (Growth/Scale) |
| Content moderation queue | No (Growth) |

---

## Resolved Decisions

| Decision | Choice | Date |
|---|---|---|
| PayPal at MVP | **Yes** — buyer checkout + seller payouts (alongside Stripe) | 2026-05-23 |
| Platform fee | **15%** | 2026-05-23 |
| File size limits | **Gumroad model** — 16 GB/file paid, 250 MB total free | 2026-05-23 |
| Refund window | **7 days** | 2026-05-23 |
| Moderation at launch | **Open publishing** (no review queue at MVP) | 2026-05-23 |
| TD submission guidelines | **Yes** — public guidelines + zip package validation | 2026-05-23 |
| `.zip` bundles at MVP | **Yes** — with automated structure checks (not TD runtime) | 2026-05-23 |
| Buyer order history (`/orders`) | **Yes** — MVP | 2026-05-23 |
| Embed purchase widget | **Post-MVP** | 2026-05-23 |
| Forum / community | **Out of scope** | 2026-05-23 |

## Open Questions

1. **Custom domain for seller shops** — Growth or Scale?

---

## Out of Scope (Explicit)

- Forum / community discussion board (ChopChopChop has one; not planned for tdsite at this time)
- Embed purchase widget (deferred to post-MVP)
- Seller custom domains (TBD: Growth or Scale)

---

## Document History

| Date | Change |
|---|---|
| 2026-05-23 | Seller pricing guidance added (bands, take-home examples, ChopChopChop context) |
| 2026-05-23 | File size limits updated to Gumroad model (16 GB paid / 250 MB free) |
| 2026-05-23 | Platform fee confirmed at 15% |
| 2026-05-23 | PayPal confirmed at MVP |
| 2026-05-23 | Initial featureset with industry-standard defaults for architecture gaps |
