# Automated Tests — Meterline LLM Cost Optimizer

Tests are written with **Vitest** (`npm run test`). Config lives in [`vitest.config.ts`](./vitest.config.ts).

## Test Suite Overview (14 tests across 3 files)

### 1. `tests/cost-engine.test.ts` (8 tests)
| Test | What it verifies |
| :--- | :--- |
| Baseline monthly spending | Exact token math (`$2.50/1M in`, `$10/1M out` on GPT-4o at 100k reqs = `$750.00`). |
| Model downgrade & top 3 alternatives | Picks a cheaper qualifying model and returns 3 ranked alternatives with `isRecommended`. |
| Prompt caching | Repeated input prefixes reduce spend versus 0% cache baseline. |
| **No double-counting proof** | Sum of all 5 optimization levers equals `currentMonthlySpend - optimizedMonthlySpend` exactly. |
| Non-stacking batch & cache rule | Honors Groq's non-stacking rule and skips routing/committed capacity when 100% of traffic is batched. |
| Zero requests | Returns `$0.00` and `0%` savings with no `NaN` or division-by-zero errors. |
| Missing model pricing | Flags `hasMissingPricing: true` and returns a warning instead of inventing prices. |
| Business condition flags | Triggers `showMeterlinePitch` when savings > `$1,000/mo` and `showAlreadyEfficientBanner` when savings < `$50/mo`. |

### 2. `tests/ai-intake.test.ts` (4 tests)
| Test | What it verifies |
| :--- | :--- |
| Valid structured payload | Accepts schema-compliant extracted workloads and preserves `inferredFields`. |
| Malformed AI output | Rejects negative requests, invalid task types, and out-of-range percentages. |
| Unknown model ID fallback | Normalizes unrecognized model IDs safely to `gpt-4o` and marks `modelId` as inferred. |
| Disabled AI handling | Returns `{ ok: false, code: "DISABLED" }` cleanly when `OPENAI_API_KEY` is unset. |

### 3. `tests/public-report.test.ts` (2 tests)
| Test | What it verifies |
| :--- | :--- |
| Public report PII stripping | Verifies `leadEmail`, `companyName`, `jobRole`, and `monthlySpendBand` never appear in serialized public reports. |
| IP rate limiting | Confirms requests beyond the configured window limit are rejected with `retryAfterSeconds`. |

## Running Tests

```bash
npm run test          # single run (used in CI)
npm run test:watch    # interactive watch mode
```


## SaaS Upgrade Verification (`tests/saas.test.ts` — 8 additional tests, 22 total)

| Test | What it verifies |
| :--- | :--- |
| Feature gates | Central `PLAN_CATALOGUE` enforces Starter/Pro/Agency permissions. |
| Subscription expiry | Expired and `past_due` subscriptions fall back to `free`; cancelled retains access until period end. |
| Password hashing | `scrypt` hashing + timing-safe verification rejects wrong passwords. |
| Session HMAC signing | Signed tokens verify cleanly and reject any tampering. |
| CSV parsing & hash | Parses OpenAI/Anthropic/generic rows and computes deterministic SHA-256 dedup hash. |
| CSV validation errors | Rejects missing cost column and invalid date strings cleanly. |
| Razorpay webhook HMAC | Accepts valid HMAC-SHA256 signature and rejects invalid/missing signatures. |
| Stripe webhook HMAC | Accepts valid `t=...,v1=...` signature and rejects tampered bodies. |


## Phase 3 Discovery & Security Verification (`tests/discovery-security.test.ts` — 5 additional tests, 27 total)

| Test | What it verifies |
| :--- | :--- |
| SSRF IP blocking | Blocks localhost, loopback (`127.0.0.1`), RFC1918 private ranges, IPv6 loopback (`::1`), IPv6-mapped IPv4 (`::ffff:127.0.0.1`), and cloud metadata (`169.254.169.254`). |
| SSRF URL scheme & host blocking | Rejects `file://`, `localhost`, `metadata.google.internal`, and URLs containing embedded credentials while allowing `https://example.com`. |
| Website discovery signal analyzer | Distinguishes `confirmed_public_signal` (high confidence) from `possible_integration` (medium confidence). |
| OAuth token encryption | AES-256-GCM round-trip encryption/decryption and tamper rejection. |
| AI Health Score | Transparent deterministic calculation strictly from observable factors. |

## Latest CI Verification

- **All 5 test files, 27/27 tests passed** in GitHub Actions CI (`ubuntu-latest`, Node.js 22 LTS).
