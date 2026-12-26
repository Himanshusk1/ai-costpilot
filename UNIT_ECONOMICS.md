# Unit Economics — Meterline (Illustrative $1M ARR Model)

> *All figures below are transparent planning assumptions for the assignment scenario, not actual historical Meterline revenue.*

## Revenue Assumptions

- **Free Tier**: LLM Cost Optimizer calculator, AI intake, shareable reports, and price-drop alerts (`$0/mo`, lead-gen engine).
- **Meterline Core (Paid SaaS)**: Automated prompt caching, smart model routing proxy, spend monitoring, and committed-capacity access.
  - **Blended Average Contract Value (ACV)**: `$12,000 / year` (`$1,000 / month` — positioned specifically for teams saving `>$1,000/mo`, so Meterline is ROI-positive from month 1).
  - **Gross Margin**: `80%` (after infra, observability, and support).

## Customer Acquisition Cost (CAC)

| Channel | Est. CAC | Notes |
| :--- | ---: | :--- |
| Organic / Shareable Reports / SEO | `$300` | Content, hosting, and minimal maintenance |
| Community & Show HN / LinkedIn | `$600` | Founder time + teardown production |
| Outbound / Paid Search | `$2,800` | Higher intent targeting `>$10k/mo` AI spend teams |
| **Blended CAC** | **`$1,500`** | Assumes ~55% organic/community, ~45% outbound/paid |

- **CAC Payback Period**: `$1,500 / ($1,000 × 0.80) = 1.88 months`
- **Illustrative LTV** (assuming 24-month average retention): `$1,000 × 24 × 0.80 = $19,200`
- **LTV : CAC Ratio**: `12.8×` (strong SaaS efficiency if churn stays ≤4%/mo)

## Conversion Funnel (Per 1,000 Calculator Visitors)

1. `1,000` visitors land on `/` or `/calculator`
2. `450` (45%) complete a workload estimate on `/results`
3. `90` (20% of completed) save a report with work email (`POST /api/reports`)
4. `27` (30% of leads) show `>$1,000/mo` savings (qualified Meterline pitch)
5. `3` (11% of qualified) convert to paid Meterline Core at `$1,000/mo`

Result: **`$3,000 MRR` added per 1,000 calculator visitors** (`0.3%` end-to-end visitor-to-paid conversion).

## Path to $1M ARR in 18 Months

- **Target ARR**: `$1,000,000` (`$83,333 MRR`)
- **Required Active Paid Customers** (at `$1,000/mo` ACV): **`84 customers`**
- **Accounting for ~2.5% monthly logo churn over 18 months**: ~`102` gross new customers acquired
- **Required Qualified Leads** (at `11%` close rate): ~`927` teams with `>$1,000/mo` savings
- **Required Saved Reports** (at `30%` qualified): ~`3,090` saved email reports
- **Required Total Calculator Visitors** (at `9%` visitor → saved report): ~`34,300` visitors over 18 months (`~1,900 visitors/month` average)


## Commercial Target: First ₹10,000 MRR (SaaS Pricing Tiers)

Configurable in `src/lib/plans.ts`:

- **Starter (₹499/mo)**: 20 customers = ₹9,980 MRR
- **Pro (₹1,499/mo)**: 7 customers = ₹10,493 MRR
- **Agency (₹2,999/mo)**: 4 customers = ₹11,996 MRR
- Realistic blended mix: e.g., **6 Starter + 3 Pro + 1 Agency = ₹10,490 MRR**.
