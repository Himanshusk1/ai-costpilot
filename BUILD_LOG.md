# Build Log — Meterline LLM Cost Optimizer

> *Note: Actual development progress is logged honestly below. Replace placeholder dates/hours with your real calendar dates and time spent as you iterate and commit across your six-day window.*

## Day 1 — [YYYY-MM-DD]
- **Hours worked**: `[X]` hrs
- **Shipped today**:
  - Installed Node.js 22 LTS and scaffolded Next.js App Router project with TypeScript and Tailwind CSS v4.
  - Researched official LLM pricing across all 6 provider categories (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq/Together AI).
  - Created centralized `src/lib/model-catalogue.ts` and domain types in `src/lib/types.ts`.
- **Learned**: Provider cache-stacking rules differ significantly (e.g., Anthropic stacks batch + cache; OpenAI/Gemini/Groq do not).
- **Stuck on**: Resolved peer dependency conflict between `vitest@5` and `@types/node@20` by upgrading `@types/node` to `^22`.
- **Tomorrow**: Finalize deterministic cost engine and API routes.

## Day 2 — [YYYY-MM-DD]
- **Hours worked**: `[X]` hrs
- **Shipped today**:
  - Built `src/lib/cost-engine.ts` using `decimal.js` with sequential non-double-counting pipeline.
  - Built strict Zod validation schemas in `src/lib/schemas.ts`.
  - Added server-side rate limiting, `$5/day` AI spend cap tracker, and `src/lib/ai-intake.ts`.
- **Learned**: Tracking `nonBatchedFraction` explicitly prevents both smart routing and committed capacity from double-counting against batched volume.
- **Stuck on**: `[Fill in real blocker if any]`
- **Tomorrow**: Add Supabase migration, API routes, and Resend email integration.

## Day 3 — [YYYY-MM-DD]
- **Hours worked**: `[X]` hrs
- **Shipped today**:
  - Created `supabase/migrations/0001_init.sql` with RLS policies blocking public reads on PII tables.
  - Implemented `/api/intake`, `/api/optimize`, `/api/reports`, `/api/reports/[id]`, `/api/alerts`, and `/api/health`.
  - Built PII-stripping serializer (`src/lib/public-report.ts`) and Resend email helpers (`src/lib/email.ts`).
- **Learned**: `[Fill in real learning]`
- **Stuck on**: `[Fill in real blocker if any]`
- **Tomorrow**: Build design system, navbar, footer, and core UI pages.

## Day 4 — [YYYY-MM-DD]
- **Hours worked**: `[X]` hrs
- **Shipped today**:
  - Built design system (`globals.css`), dark/light theme support, shadcn/ui-style primitives, and `localStorage` workload context.
  - Implemented Landing (`/`), Calculator (`/calculator`), AI Intake (`/intake`), Review (`/review`), and Results (`/results`) pages with Recharts visualizations.
- **Learned**: `[Fill in real learning]`
- **Stuck on**: `[Fill in real blocker if any]`
- **Tomorrow**: Add public shareable report page, OG image, alerts, legal pages, and tests.

## Day 5 — [YYYY-MM-DD]
- **Hours worked**: `[X]` hrs
- **Shipped today**:
  - Built `/report/[id]` with dynamic `opengraph-image.tsx` and graceful `not-found.tsx`.
  - Built `/save`, `/alerts`, `/privacy`, and `/terms` pages.
  - Added Vitest test suite (`tests/`), GitHub Actions CI workflow (`.github/workflows/ci.yml`), and Ubuntu VPS deployment configs (`ecosystem.config.cjs`, `nginx.conf.example`, `.env.example`).
- **Learned**: `[Fill in real learning]`
- **Stuck on**: `[Fill in real blocker if any]`
- **Tomorrow**: Complete documentation review, real Lighthouse audit, Supabase/Resend live smoke test, and demo recording.

## Day 6 — [YYYY-MM-DD]
- **Hours worked**: `[X]` hrs
- **Shipped today**:
  - `[Fill in: live VPS deploy, Lighthouse mobile audit screenshots, real customer interviews, demo video link, final polish]`
- **Learned**: `[Fill in real learning]`
- **Stuck on**: `[Fill in real blocker if any]`
- **Tomorrow**: Submit assignment.
