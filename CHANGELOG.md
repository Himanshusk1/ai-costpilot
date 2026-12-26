# Changelog — Aivanta

## Phase 3 — Aivanta Brand & AI Cost Intelligence Platform (2026-12-23)
- Rebranded application to **Aivanta** (*"AI Cost Intelligence. Smarter AI Spending."*) with BitZech-inspired `#1E5EFF` electric royal blue & `#060D24` midnight navy design system.
- Created custom Aivanta SVG logo, wordmark, and favicon (`src/app/icon.svg`).
- Added SSRF-protected **AI Discovery** website scanner (`src/lib/ssrf-guard.ts`, `src/lib/discovery-scanner.ts`, `/api/discovery/scan`, `/discovery`, `/dashboard/discovery`).
- Added extensible OAuth email adapters with AES-256-GCM token encryption (`src/lib/oauth-adapters.ts`) and provider usage adapter registry (`src/lib/provider-adapters.ts`).
- Added transparent, formula-driven **AI Cost Health Score** (`src/lib/health-score.ts`) inside `/dashboard`.
- Added SEO pages (`/features`, `/use-cases`, `/docs`, `/security`, `/about`, `/contact`, `/optimize/[slug]`), `sitemap.ts`, and `robots.ts`.
- Added 5 new security/discovery Vitest tests (27 total).

## Phase 2 — Monetizable SaaS Upgrade (2026-12-23)
- Added central plan catalogue (`Free`, `Starter ₹499`, `Pro ₹1,499`, `Agency ₹2,999`), server-side auth (`scrypt` + HMAC sessions), separate `/dashboard/*` shell with `307` server-side redirects, CSV import engine, budget alerts, Razorpay/Stripe billing webhooks, admin overview, and `0002_saas.sql`.

## Phase 1 — LLM Cost Optimizer MVP (2026-12-23)
- Built deterministic `decimal.js` cost engine, 6-provider verified model catalogue, manual calculator, optional OpenAI plain-English intake with `$5/day` cap, shareable PII-free reports with dynamic OG images, and 13 required assignment docs.
