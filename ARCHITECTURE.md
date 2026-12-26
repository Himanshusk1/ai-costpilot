# Architecture — Meterline LLM Cost Optimizer

## System Diagram

```mermaid
flowchart LR
    U["User Browser"] -->|"HTTPS"| N["Nginx Reverse Proxy"]
    N -->|"127.0.0.1:3000"| APP["Next.js App Router (PM2)"]

    APP -->|"Client state"| LS["localStorage Persistence"]
    APP -->|"POST /api/intake"| RL["Rate Limiter & $5/day Spend Cap"]
    RL -->|"Structured JSON Schema"| OAI["OpenAI API"]
    OAI -->|"Zod Validation"| APP

    APP -->|"Pure deterministic math"| CE["Cost Engine (decimal.js)"]
    CE --> MC["Centralized Model Catalogue"]

    APP -->|"POST /api/reports & /api/alerts"| DB["Supabase PostgreSQL (RLS)"]
    APP -->|"GET /report/[id]"| SER["PII-Stripping Public Serializer"]
    SER --> OG["Dynamic Open Graph Image"]
    APP -->|"Transactional Email"| RE["Resend API"]
```

## Optimization Pipeline (Non-Double-Counting)

Every workload line flows sequentially through six deterministic stages in `src/lib/cost-engine.ts`:

1. **Baseline Spend**: `requests × (avgInputTokens × inputRate + avgOutputTokens × outputRate) / 1,000,000`
2. **Model Downgrade**: Selects the cheapest qualifying model meeting the user's `qualityRequirement` for that `taskType` (never more expensive than the current model).
3. **Prompt Caching**: Applies provider-specific cache-read pricing (and amortized cache-write premium when applicable) solely to the `repeatedPrefixPct` of input tokens.
4. **Batch Pricing**: Applies the provider's batch discount to `batchEligiblePct` of traffic.
   - If `batchStacksWithCache === true` (e.g. Anthropic), batch applies on top of post-cache spend.
   - If `batchStacksWithCache === false` (e.g. OpenAI, Gemini, Groq), batch is compared against the post-cache slice and applied only if it yields extra savings.
5. **Smart Routing**: Applies strictly to the *remaining non-batched fraction* (`1 - batchFraction`) so batched traffic is never double-counted.
6. **Committed Capacity (20%)**: Optional flat 20% discount applied strictly to the *remaining eligible non-batched list-price spend*.

**Invariant verified by Vitest**: `sum(all lever savings) === baseline - optimized`.

## Data Flow & Privacy Boundary

- `reports` and `workload_lines` store non-PII calculation snapshots readable by public `/report/[id]` routes.
- `leads` and `price_alert_subscriptions` are locked down with deny-all RLS policies for `anon`/`authenticated`; only the Next.js server using `SUPABASE_SERVICE_ROLE_KEY` can insert.
- `serializePublicReport()` in `src/lib/public-report.ts` uses an explicit allowlist so private fields (`leadEmail`, `companyName`, `jobRole`, `monthlySpendBand`) can never leak into public JSON, HTML, or Open Graph images.

## AI Cost & Latency Protection

- **Server-only API key**: `OPENAI_API_KEY` is never exposed to client bundles.
- **Input limit**: Max `2,000` characters per intake description and `16 KB` body size.
- **Rate limit**: 10 intake requests/hour/IP.
- **Timeout**: 15-second request timeout with graceful fallback to manual entry.
- **Hard daily spend cap**: `AI_DAILY_SPEND_CAP_USD` (default `$5.00/day`) tracked per UTC day.
- **Zero-dependency fallback**: The app runs completely with `AI_INTAKE_ENABLED=false` or no API key.

## Scaling to 10,000 Reports / Day

At 10,000 reports/day (~0.12 req/s average, ~2–5 req/s peak):

1. **Shared rate-limit & spend-cap state**: Replace in-memory maps with Redis/Upstash so limits remain consistent across multiple PM2/container instances.
2. **Database indexing & pooling**: Enable Supavisor/PgBouncer transaction pooling on Supabase PostgreSQL; add read replicas or ISR/CDN caching for immutable `/report/[id]` pages.
3. **Async email queue**: Offload Resend calls to a lightweight background queue (e.g. BullMQ or Inngest) so `POST /api/reports` returns fast without waiting on SMTP/HTTP email latency.
4. **Pricing catalogue sync**: Automate weekly pricing verification checks against official provider endpoints with human PR review before updating `src/lib/model-catalogue.ts`.
5. **Observability**: Add structured JSON logging, OpenTelemetry latency metrics, and alerts on AI intake error rate or spend-cap saturation.
