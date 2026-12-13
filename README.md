# Your Huckleberry (`yourhuckleberry.in`)

**100% Pure Vegetarian & Eggless Bakery · Nungambakkam, Chennai**  
Live storefront: [https://yourhuckleberry.in](https://yourhuckleberry.in) · Instagram: [@huckleberry.inn](https://www.instagram.com/huckleberry.inn)

Zero-build-step static storefront hosted on GitHub Pages (`huckleberry-frontend` & `main`), backed by **Firebase Auth + Cloud Firestore** (`your-huckleberry`) and a **Cloudflare Worker + Resend** transactional email relay (`huckleberry-mail-relay`).

---

## Architecture Overview

| Layer | Files | Responsibility |
| :--- | :--- | :--- |
| **Public Pages** | `index.html`, `collection.html`, `custom-cakes.html`, `gallery.html`, `pipeline.html`, `location.html`, `faq.html`, `policies.html`, `checkout.html` (`atelier.html` redirect) | Semantic HTML5 pages with shared partials (`partials/header.html`, `partials/footer.html`) mounted by `js/include.js`. |
| **Design System** | `css/main.css`, `css/tokens.css`, `css/components.css` | Cascade-layered CSS (`@layer reset, tokens, base, layout, components, utilities`), self-hosted variable `Fraunces` & `Hanken Grotesk` fonts (`assets/fonts/`), zero disallowed `!important`, zero storefront inline `style=""`. |
| **Motion & Hero** | `js/hero-stage.js`, `js/motion-craft.js` | Critically damped scroll-scrubbed Belgian Caramel Chocolate Tart frame canvas (with off-screen `IntersectionObserver` pause/resume) + lightweight scroll reveals and magnetic tactile hover states. |
| **Storefront Client** | `app.js`, `data.js` | Unified `PricingEngine` (`TASTE39`, `DROPATDOOR`, `FIRSTTRY`), verified customer auth & OTP modal, cross-tab synced Order Bag, full-page Direct UPI Checkout, 38 Signature Cakes directory, 7 PM Evening Saver live countdown, and `#HK-XXXXXX` order tracker. |
| **Cloud Backend** | `firebase-config.js`, `firebase-service.js`, `firestore.rules`, `firestore.indexes.json` | Firebase v11 modular Web SDK client (`orders`, isolated `order_proofs`, public `order_tracking`, atomic 1-per-account `coupon_claims`, `users`, `email_registry`, `consultations`, `flash_config`, `flash_items`). |
| **Kitchen Ops** | `admin.html` | Restricted kitchen command dashboard: UPI proof audit lightbox, 4-stage pipeline with regression & cancellation guards, 7 PM Evening Saver inventory & price validation, custom cake calls, and normalized-phone Buyers CRM + CSV export. |
| **Email Relay** | `worker/email-relay.js`, `worker/wrangler.toml` | Cloudflare Worker keeping `RESEND_API_KEY` & `OTP_HMAC_SECRET` server-side for `orders@yourhuckleberry.in` order/status updates and `hello@yourhuckleberry.in` 6-digit OTPs & password recovery. |
| **SEO & Discovery** | `sitemap.xml`, `robots.txt`, `llms.txt`, `CNAME` | Search engine & AI discovery metadata synced to live Chennai offerings and pricing. |

---

## Local Development

```bash
# 1. Start local static server
python3 -m http.server 8080

# 2. Enable repo pre-commit quality gates once per clone
git config core.hooksPath .githooks
```

Open `http://localhost:8080/` for the storefront or `http://localhost:8080/admin.html` for Kitchen Operations.

---

## Quality Gates (CI & Pre-Commit)

Every commit and push to `main` or `huckleberry-frontend` runs:

1. **JavaScript & ESM Syntax Check:** `app.js`, `data.js`, `firebase-config.js`, `js/include.js`, `js/hero-stage.js`, `js/motion-craft.js`, `firebase-service.js`, `worker/email-relay.js`.
2. **Anti-Slop & Copy Gate:** `bash scripts/check-banned-vocab.sh` (`0` banned legacy vocabulary across HTML, JS, config, and `llms.txt`, `0` slop glyphs, `0` motion-slop libraries).
3. **CSS Debt Gate:** `bash scripts/check-css-debt.sh` (`0` disallowed `!important`, `0` inline `style=""` across storefront HTML).

---

## Operations Quick Reference

- **Deploy Frontend:** Push to `main` and `huckleberry-frontend` (GitHub Pages serves `yourhuckleberry.in` directly).
- **Deploy Firestore Rules:** `npx -y firebase-tools@latest deploy --only firestore:rules --project your-huckleberry --non-interactive`
- **Deploy Email Relay Worker:** `cd worker && npx wrangler deploy` (secrets `RESEND_API_KEY` and `OTP_HMAC_SECRET` stay encrypted in Cloudflare).
- **Verify Live Relay Health:** `curl -sS https://huckleberry-mail-relay.agenerativeslice.workers.dev/health`
