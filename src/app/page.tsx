import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import {
  MODEL_CATALOGUE,
  PRICING_VERIFIED_DATE,
  PROVIDER_META,
} from "@/lib/model-catalogue";
import { PLAN_LIST, formatInr } from "@/lib/plans";
import { formatPricePerMillion } from "@/lib/utils";
import { HeroEstimator } from "@/components/hero-estimator";
import { Button } from "@/components/ui/button";

const FEATURED_INDEX_IDS = [
  "gpt-4.1",
  "gpt-5-mini",
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
  "gemini-2.5-pro",
  "gemini-2.5-flash",
  "mistral-small-4",
  "deepseek-flash",
  "groq-gpt-oss-120b",
];

const PIPELINE_STEPS = [
  {
    num: "01",
    title: "Model downgrade",
    body: "Identifies the lowest-cost model in our catalogue that satisfies your chosen quality tier for that specific task — never swapping blindly.",
  },
  {
    num: "02",
    title: "Prompt caching",
    body: "Prices repeated system prompts and context prefixes using each provider's real cache-read rate, including amortized write overhead where applicable.",
  },
  {
    num: "03",
    title: "Batch & routing",
    body: "Applies async Batch API discounts without illegal stacking, then routes only the remaining real-time simple requests to a smaller model.",
  },
  {
    num: "04",
    title: "Committed capacity",
    body: "Models an optional flat 20% committed-use discount exclusively on the remaining non-batched list-price spend.",
  },
];

const FAQS = [
  {
    q: "Does AI CostPilot use an LLM to calculate my costs?",
    a: "No. Every dollar figure comes from a deterministic decimal.js engine reading verified official provider list prices. OpenAI is only used optionally on the plain-English intake page to parse text into editable workload fields.",
  },
  {
    q: "How do you prevent double-counting savings?",
    a: "Levers execute sequentially against the remaining bill: model downgrade → prompt caching → batch pricing → smart routing → committed capacity. Incompatible discounts (such as non-stackable batch + cache on OpenAI, Gemini, or Groq) are never combined.",
  },
  {
    q: "Do I need an account or API keys to try it?",
    a: "No login and no API keys required. Your workloads persist in your browser's localStorage. Email is only asked if you choose to save a shareable report link or subscribe to price-drop alerts.",
  },
  {
    q: "Are email and company details hidden on public report links?",
    a: "Yes. Every public /report/[id] page passes through an explicit allowlist serializer that strips email addresses, company names, job roles, and spend bands before rendering.",
  },
  {
    q: "Where do your model prices come from?",
    a: `Every rate links directly to its official provider pricing page (verified ${PRICING_VERIFIED_DATE}). If a price is missing or unpublished, we flag it honestly instead of inventing numbers.`,
  },
];

export default function LandingPage() {
  const indexModels = FEATURED_INDEX_IDS.map((id) =>
    MODEL_CATALOGUE.find((m) => m.id === id)
  ).filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <div className="flex flex-col">
      {/* ── Hero ──────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-border bg-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-aivanta-grid [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_78%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-aivanta-glow"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6 lg:pt-4">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#1e5eff]/25 bg-[#1e5eff]/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[#1e5eff] dark:text-[#60a5fa]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                AI CostPilot · AI API Cost Optimization Platform
              </div>

              <h1 className="text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[3.1rem]">
                Know every AI service your business uses. Understand what it costs. Discover where to save.
              </h1>

              <p className="mt-5 max-w-lg text-[16px] leading-[1.6] text-muted-foreground">
                Discover public AI integrations, track actual provider bills via CSV, and run
                deterministic, non-double-counted model optimization across six provider
                categories.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="accent">
                  <Link href="/discovery">
                    Discover Your AI Footprint
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/calculator">Calculate AI Costs — Free</Link>
                </Button>
              </div>

              <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Auth required</dt>
                  <dd className="mt-0.5 font-mono text-sm font-medium text-foreground">None</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Calculation</dt>
                  <dd className="mt-0.5 font-mono text-sm font-medium text-foreground">
                    Deterministic
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Share links</dt>
                  <dd className="mt-0.5 font-mono text-sm font-medium text-foreground">
                    PII-free
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <HeroEstimator />
            </div>
          </div>
        </div>
      </section>

      {/* ── Provider strip ────────────────────────────────────────────────────── */}
      <section className="border-b border-border bg-background py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 sm:px-6">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Coverage
          </span>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[13px] font-medium text-foreground/80">
            {Object.entries(PROVIDER_META).map(([id, meta]) => (
              <span key={id}>{meta.shortName}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Sequential Pipeline (editorial numbered grid) ────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
              Methodology
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
              Savings that survive a CFO review.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Naive calculators multiply discounts together and promise impossible 95% cuts.
              AI CostPilot runs each optimization lever strictly against the remaining spend.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-x-10 gap-y-8 border-t border-border pt-8 sm:grid-cols-2 lg:col-span-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {PIPELINE_STEPS.map((step) => (
              <div key={step.num} className="space-y-2">
                <div className="font-mono text-xs font-medium text-[#0d6e4e] dark:text-[#22a378]">
                  {step.num}
                </div>
                <h3 className="text-base font-semibold tracking-[-0.01em] text-foreground">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live Pricing Index Table ──────────────────────────────────────────── */}
      <section className="border-y border-border bg-card py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Pricing Index · USD per 1M tokens
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                Official rates, side by side.
              </h2>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/calculator">
                Compare all {MODEL_CATALOGUE.length} models
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border bg-muted/50 text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Model</th>
                  <th className="px-4 py-3 font-medium">Host</th>
                  <th className="px-4 py-3 font-medium text-right">Input</th>
                  <th className="px-4 py-3 font-medium text-right">Output</th>
                  <th className="px-4 py-3 font-medium text-right">Cache read</th>
                  <th className="px-4 py-3 font-medium text-right">Batch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {indexModels.map((model) => (
                  <tr
                    key={model.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                      {model.displayName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {model.hostLabel}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatPricePerMillion(model.pricing.inputPerMillion)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatPricePerMillion(model.pricing.outputPerMillion)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground">
                      {formatPricePerMillion(model.pricing.cacheReadPerMillion)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground">
                      {model.pricing.batchDiscountFraction
                        ? `${Math.round(model.pricing.batchDiscountFraction * 100)}% off${model.pricing.batchStacksWithCache ? "*" : ""}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            * Anthropic Batch API stacks with prompt caching. DeepSeek rates reflect peak
            standard pricing; off-peak is 50% lower.
          </p>
        </div>
      </section>

      {/* ── Naive vs Sequential Comparison ───────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
              Honest Accounting
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              We tell you when your stack is already lean.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              If your projected savings fall below $50/month, AI CostPilot skips the sales pitch
              and points you to price-drop notifications instead. And if a model is missing
              pricing data, we flag it rather than guessing.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild variant="accent">
                <Link href="/calculator">
                  Run your own numbers
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/alerts">Set up price alerts</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="border-b border-border bg-muted/40 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                Illustrative: $10,000/mo baseline · 50% cached + 50% batched
              </div>
              <div className="divide-y divide-border text-sm">
                <div className="flex items-center justify-between px-5 py-3.5">
                  <span className="text-muted-foreground">Naive calculator (adds discounts)</span>
                  <span className="font-mono tabular-nums line-through text-muted-foreground">
                    −$9,500 / mo (inflated)
                  </span>
                </div>
                <div className="flex items-center justify-between px-5 py-3.5">
                  <span className="font-medium text-foreground">
                    AI CostPilot sequential engine
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#0d6e4e] dark:text-[#22a378]">
                    Scoped to remaining spend
                  </span>
                </div>
                <div className="flex items-center justify-between px-5 py-3.5 text-xs text-muted-foreground">
                  <span>Incompatible discount stacking</span>
                  <span className="font-mono">Blocked automatically</span>
                </div>
                <div className="flex items-center justify-between px-5 py-3.5 text-xs text-muted-foreground">
                  <span>Floating-point rounding drift</span>
                  <span className="font-mono">decimal.js (20-digit precision)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing Preview ──────────────────────────────────────────────────── */}
      <section className="border-t border-border bg-background py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Plans &amp; Pricing
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                Free calculator forever. Paid plans for ongoing tracking.
              </h2>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/pricing">
                Compare all features
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            {PLAN_LIST.map((plan) => (
              <div key={plan.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="text-sm font-semibold">{plan.name}</div>
                  <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
                    {formatInr(plan.monthlyPriceInr)}
                    <span className="text-xs font-normal text-muted-foreground">/mo</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{plan.tagline}</p>
                </div>
                <Button
                  asChild
                  size="sm"
                  variant={plan.recommended ? "accent" : "outline"}
                  className="mt-5 w-full"
                >
                  <Link href={plan.id === "free" ? "/calculator" : "/pricing"}>
                    {plan.id === "free" ? "Start Free" : `View ${plan.name}`}
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQs (clean hairline accordion) ──────────────────────────────────── */}
      <section className="border-t border-border bg-card py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            Common questions
          </h2>

          <div className="mt-8 divide-y divide-border border-y border-border">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-[15px] font-medium text-foreground">
                  <span>{faq.q}</span>
                  <Plus
                    className="faq-plus h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-lg border border-border bg-background p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h3 className="text-lg font-semibold tracking-[-0.015em] text-foreground">
                Ready to audit your LLM bill?
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Takes 60 seconds. No signup, no API keys.
              </p>
            </div>
            <Button asChild size="lg" variant="accent">
              <Link href="/calculator">
                Calculate Your AI Savings
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
