# AI CostPilot — AI API Cost Optimization Platform

[![CI](https://github.com/Himanshusk1/ai-costpilot/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Himanshusk1/ai-costpilot/actions/workflows/ci.yml)

**AI CostPilot** is an AI API cost optimization platform that helps developers, startups, agencies, and engineering teams discover their AI usage, understand API spending, identify non-double-counted savings, and share PII-free cost reports. *(Historical assignment documentation also references the initial project codename Meterline.)*

A production-quality SaaS web application that helps developers, startups, and engineering teams model their LLM API spend, discover cheaper suitable models, calculate non-double-counted savings, and share PII-free optimization reports.

> *Meterline is a fictional company created for a Web Development Intern hiring assignment.*

## Screenshots & Demo Video

- **Screenshots**: `[Add screenshots of /, /calculator, /results, and /report/[id] after launching locally]`
- **Demo Video**: `[Add Loom / YouTube demo link once recorded]`

## Key Features

1. **Multi-Provider Workload Calculator** (`/calculator`): Add, edit, and delete workload lines across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models (Groq / Together AI). State persists automatically in `localStorage`.
2. **Optional AI Plain-English Intake** (`/intake` & `/review`): Paste natural-language descriptions to extract structured JSON workload lines via OpenAI with strict Zod validation, inferred-field badges, rate limiting, a 15-second timeout, and a hard `$5/day` spend cap. Falls back automatically to manual entry when disabled or unavailable.
3. **Deterministic Cost Engine** (`src/lib/cost-engine.ts`): Decimal-safe (`decimal.js`) TypeScript pipeline executing strictly in order (`model downgrade → prompt caching → batch pricing → smart routing → committed capacity`) with zero double-counting and honest missing-price handling.
4. **Interactive Results Dashboard** (`/results`): Recharts visualizations, top 3 suitable model alternatives per workload with trade-offs, step-by-step calculation table, `>$1,000/mo` Meterline callout, and honest `<$50/mo` efficiency banner.
5. **Database, Leads & Transactional Email** (`/save` & `/alerts`): Supabase PostgreSQL schema with Row Level Security (`supabase/migrations/0001_init.sql`) and Resend email delivery. Includes local in-memory fallback when Supabase credentials are absent.
6. **Public Shareable Reports** (`/report/[id]`): Unique URLs with dynamic `opengraph-image.tsx` previews, Twitter/X metadata, copy-link button, graceful 404 page, and strict allowlist PII stripping.

## Tech Stack

- **Framework**: Next.js (App Router), React 19, TypeScript
- **Styling & UI**: Tailwind CSS v4, Radix UI primitives, `lucide-react`, `next-themes`
- **Charts**: Recharts
- **Validation & Math**: Zod, `decimal.js`
- **Backend / Data**: Next.js API routes, Supabase PostgreSQL (with RLS)
- **AI & Email**: OpenAI API (structured JSON schema output), Resend
- **Testing & CI**: Vitest, ESLint, TypeScript, GitHub Actions (`.github/workflows/ci.yml`)
- **Deployment**: Ubuntu 24.04 VPS, Node.js 22 LTS, Nginx, PM2, Let's Encrypt

## Local Installation

```bash
git clone <your-repo-url>
cd llm-cost-optimizer
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

See `.env.example` for every variable:

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL for shareable links & Open Graph metadata |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional in dev | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional in dev | Server-only key for writing reports, leads & alerts |
| `AI_INTAKE_ENABLED` | Optional | Set `"false"` to disable OpenAI intake |
| `OPENAI_API_KEY` | Optional | Server-only key for plain-English intake |
| `OPENAI_INTAKE_MODEL` | Optional | Defaults to `gpt-4.1-mini` |
| `AI_DAILY_SPEND_CAP_USD` | Optional | Hard daily cap for AI intake (default `5`) |
| `RESEND_API_KEY` | Optional | Server-only key for sending report & alert emails |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address in Resend |

## Database Setup (Supabase)

1. Create a Supabase project.
2. Run [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql) in the SQL Editor.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` (or server `.env`).

## Ubuntu VPS Deployment (Node 22 + PM2 + Nginx + HTTPS)

1. **Initial setup on Ubuntu VPS**:
   ```bash
   sudo mkdir -p /var/www/llm-cost-optimizer
   sudo chown $USER:$USER /var/www/llm-cost-optimizer
   git clone <your-repo-url> /var/www/llm-cost-optimizer
   cd /var/www/llm-cost-optimizer
   cp .env.example .env.local   # fill in production values
   npm ci
   npm run build
   ```
2. **Start with PM2**:
   ```bash
   sudo npm install -g pm2
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```
3. **Configure Nginx + Let's Encrypt**:
   ```bash
   sudo cp nginx.conf.example /etc/nginx/sites-available/llm-cost-optimizer
   # Edit server_name to your domain
   sudo ln -s /etc/nginx/sites-available/llm-cost-optimizer /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d your-domain.com
   ```
4. **Update & Restart**:
   ```bash
   cd /var/www/llm-cost-optimizer
   git pull origin main && npm ci && npm run build
   pm2 restart llm-cost-optimizer
   ```
5. **Troubleshooting**:
   ```bash
   pm2 logs llm-cost-optimizer --lines 100
   curl http://127.0.0.1:3000/api/health
   sudo nginx -t && sudo tail -n 50 /var/log/nginx/error.log
   ```

## Five Engineering Trade-Offs

1. **In-memory rate limiter & spend cap vs. Redis**: Simple zero-infra reliability for a single VPS deployment; would move to Redis/Upstash before horizontally scaling across multiple Node workers.
2. **Ephemeral in-memory storage fallback**: Lets reviewers run the entire app locally without provisioning Supabase first, while keeping full PostgreSQL + RLS ready when env vars are supplied.
3. **Amortized cache-write cost (20 reads/write)**: Anthropic charges a 1.25x write premium on a 5-minute TTL. Amortizing across 20 reads is a transparent heuristic documented right inside the breakdown UI.
4. **Sequential non-stacking optimization pipeline**: Produces more conservative savings estimates than naive multiplicative calculators, trading flashy headline numbers for financial credibility.
5. **Static verified pricing catalogue in TypeScript**: Guarantees zero runtime scraping failures and deterministic tests, at the trade-off of requiring periodic PRs/cron syncs to update model pricing.

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [BUILD_LOG.md](./BUILD_LOG.md)
- [RETRO.md](./RETRO.md)
- [TESTS.md](./TESTS.md)
- [PRICING_SOURCES.md](./PRICING_SOURCES.md)
- [MODEL_TIERS.md](./MODEL_TIERS.md)
- [PROMPTS.md](./PROMPTS.md)
- [GTM.md](./GTM.md)
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md)
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md)
- [LANDING_COPY.md](./LANDING_COPY.md)
- [METRICS.md](./METRICS.md)


---

## SaaS Upgrade (Monetizable Plans, Accounts, CSV & Billing)

All original anonymous calculator features remain free with **no login required**. The SaaS upgrade adds:

- **Plans & Entitlements** (`src/lib/plans.ts`): Free (`₹0`), Starter (`₹499/mo`), Pro (`₹1,499/mo`), Agency (`₹2,999/mo`). Enforced server-side across API routes.
- **Authentication & Data Isolation** (`src/lib/auth.ts`, `/auth/*`): `scrypt` password hashing, HMAC-SHA256 `HttpOnly` session cookies, password reset flow, and permanent account deletion (`DELETE /api/auth/account`).
- **Spending Dashboard & CSV Imports** (`/dashboard`, `src/lib/csv-import.ts`): Safe CSV parsing (max 2 MB, SHA-256 deduplication, OpenAI/Anthropic/generic column detection, preview before commit). Clearly labels imported actuals vs. modelled estimates.
- **Budget Alerts**: Monthly thresholds (`50%`, `75%`, `90%`, `100%`) evaluated against imported CSV usage with Resend notifications.
- **Agency Client Workspaces & PDF Export**: Multi-workspace support with client flags, share-link revocation (`PATCH /api/reports/[id]/visibility`), and print-ready PDF download buttons.
- **Provider-Independent Billing** (`src/lib/billing.ts`): Razorpay (INR) & Stripe (USD) checkout + HMAC-verified webhooks (`/api/billing/webhooks/*`). Never trusts frontend redirects to grant paid access.
- **Admin Dashboard** (`/admin`, `GET /api/admin/overview`): Strictly server-enforced via `role === "admin"` (`ADMIN_EMAILS`).
- **Database Migration**: Run [`supabase/migrations/0002_saas.sql`](./supabase/migrations/0002_saas.sql) after `0001_init.sql`.
