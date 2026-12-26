"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Mail,
  TrendingDown,
} from "lucide-react";
import { optimizePortfolio } from "@/lib/cost-engine";
import { PRICING_VERIFIED_DATE, TASK_TYPE_META } from "@/lib/model-catalogue";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatPricePerMillion,
} from "@/lib/utils";
import { useWorkloads } from "@/components/workload-context";
import { SavingsChart } from "@/components/savings-chart";
import { SaveReportForm } from "@/components/save-report-form";
import { PrintReportButton } from "@/components/print-report-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ResultsPage() {
  const { workloads, includeCommittedCapacity, setIncludeCommittedCapacity, hydrated } =
    useWorkloads();
  const [showSavePanel, setShowSavePanel] = React.useState(false);

  const result = React.useMemo(
    () => optimizePortfolio(workloads, { includeCommittedCapacity }),
    [workloads, includeCommittedCapacity]
  );

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Cost Analysis · Pricing verified {PRICING_VERIFIED_DATE}
          </span>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em]">
            Optimization Results
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sequential, non-double-counted savings across {result.workloads.length} workload
            {result.workloads.length === 1 ? "" : "s"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="mr-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
            <input
              type="checkbox"
              checked={includeCommittedCapacity}
              onChange={(e) => setIncludeCommittedCapacity(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            Committed 20%
          </label>
          <PrintReportButton />
          <Button asChild variant="outline" size="sm">
            <Link href="/calculator">
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              Edit workloads
            </Link>
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => setShowSavePanel((v) => !v)}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Save &amp; Share Report
          </Button>
        </div>
      </div>

      {/* Special Business Condition 1: Savings > $1,000/month */}
      {result.showMeterlinePitch && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 dark:border-emerald-800 dark:bg-emerald-950/40">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="success">High-impact opportunity</Badge>
                <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  Over $1,000/mo identified
                </span>
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                Capture an additional layer of savings with AI CostPilot
              </h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                At {formatCurrency(result.monthlySavings)}/mo in estimated savings (
                {formatCurrency(result.annualSavings)}/yr), AI CostPilot helps engineering teams
                automate prompt caching, smart routing policies, and committed-capacity
                discounts across providers without rewriting application code.
              </p>
            </div>
            <Button
              variant="accent"
              className="shrink-0"
              onClick={() => setShowSavePanel(true)}
            >
              Email me this savings plan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* Special Business Condition 2: Savings < $50 or already efficient */}
      {result.showAlreadyEfficientBanner && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-800/70 dark:bg-sky-950/30">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Your current stack is already well-optimized
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  We found only {formatCurrency(result.monthlySavings)}/mo in potential
                  savings. Rather than inventing fake numbers, we recommend monitoring for
                  future price drops or smaller model releases.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="shrink-0">
              <Link href="/alerts">
                <BellRing className="h-4 w-4" aria-hidden="true" />
                Get price-drop alerts
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Missing pricing honesty notice */}
      {result.hasAnyMissingPricing && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              One or more workloads reference incomplete pricing data and were excluded from
              totals rather than guessed.
            </span>
          </div>
        </div>
      )}

      {/* Inline Save / Email Report panel */}
      {showSavePanel && (
        <Card className="border-primary/20 shadow-md">
          <CardHeader>
            <CardTitle>Save &amp; generate public shareable report</CardTitle>
            <CardDescription>
              We&apos;ll create a unique URL with Open Graph previews for Slack, LinkedIn, or
              investors. Your email and company name stay private.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SaveReportForm
              workloads={workloads}
              includeCommittedCapacity={includeCommittedCapacity}
            />
          </CardContent>
        </Card>
      )}

      {/* KPI Ledger Strip */}
      <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <KpiCell
          label="Current monthly spend"
          value={formatCurrency(result.currentMonthlySpend)}
          sublabel="Standard list-price baseline"
        />
        <KpiCell
          label="Optimized monthly spend"
          value={formatCurrency(result.optimizedMonthlySpend)}
          sublabel="After sequential levers"
          highlight
        />
        <KpiCell
          label="Monthly savings"
          value={formatCurrency(result.monthlySavings)}
          sublabel={`${formatPercent(result.savingsPct)} cost reduction`}
          highlight
        />
        <KpiCell
          label="Annualized savings"
          value={formatCurrency(result.annualSavings)}
          sublabel="Projected 12-month impact"
        />
      </div>

      {/* Charts */}
      <Card>
        <CardHeader>
          <CardTitle>Savings breakdown by optimization lever</CardTitle>
          <CardDescription>
            Each lever is applied strictly to the remaining cost from the previous step — zero
            double-counting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SavingsChart
            leverSavings={result.leverSavings}
            currentMonthlySpend={result.currentMonthlySpend}
            optimizedMonthlySpend={result.optimizedMonthlySpend}
          />
        </CardContent>
      </Card>

      {/* Per-workload breakdown & top 3 alternatives */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight">Per-workload analysis</h2>
        {result.workloads.map((wl) => (
          <Card key={wl.workloadId} className="overflow-hidden">
            <CardHeader className="border-b border-border/70 bg-muted/30">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{wl.workloadName}</CardTitle>
                    <Badge variant="outline">{TASK_TYPE_META[wl.taskType].label}</Badge>
                  </div>
                  <CardDescription className="mt-1">
                    {formatNumber(wl.requestsPerMonth)} req/mo ·{" "}
                    {formatNumber(wl.avgInputTokens)} in / {formatNumber(wl.avgOutputTokens)}{" "}
                    out tokens · Current:{" "}
                    <strong className="text-foreground">
                      {wl.currentModel?.displayName ?? "Unknown"}
                    </strong>{" "}
                    → Recommended:{" "}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {wl.recommendedModel?.displayName ?? "Unknown"}
                    </strong>
                  </CardDescription>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs text-muted-foreground">Workload savings</div>
                  <div className="text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(wl.monthlySavings)}/mo{" "}
                    <span className="text-sm font-medium">
                      ({formatPercent(wl.savingsPct)})
                    </span>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-5">
              {/* Top 3 suitable model alternatives */}
              <div>
                <h4 className="mb-3 text-sm font-semibold">
                  Top 3 suitable model options
                </h4>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {wl.topAlternatives.map((alt) => (
                    <div
                      key={alt.model.id}
                      className={`rounded-lg border p-4 ${
                        alt.isRecommended
                          ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20"
                          : "border-border bg-card"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-foreground">
                            {alt.model.displayName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {alt.model.hostLabel}
                          </div>
                        </div>
                        <Badge
                          variant={
                            alt.isRecommended
                              ? "success"
                              : alt.isCurrent
                                ? "info"
                                : "outline"
                          }
                        >
                          {alt.isRecommended
                            ? "Recommended"
                            : alt.isCurrent
                              ? "Current"
                              : alt.qualityTier}
                        </Badge>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between">
                        <div className="text-lg font-bold tabular-nums">
                          {formatCurrency(alt.estimatedMonthlyCost)}/mo
                        </div>
                        {alt.savingsVsCurrent > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <TrendingDown className="h-3 w-3" />
                            -{formatPercent(alt.savingsPct)}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 text-xs text-muted-foreground font-mono">
                        {formatPricePerMillion(alt.model.pricing.inputPerMillion)} in /{" "}
                        {formatPricePerMillion(alt.model.pricing.outputPerMillion)} out per 1M
                        · Tier: {alt.qualityTier}
                      </div>

                      <p className="mt-2.5 text-xs text-foreground">
                        {alt.recommendationReason}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Trade-off: {alt.tradeOffs}
                      </p>
                      <a
                        href={alt.model.pricingSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground underline hover:text-foreground"
                      >
                        Official pricing
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Step-by-step calculation breakdown */}
              <div>
                <h4 className="mb-3 text-sm font-semibold">
                  Sequential calculation breakdown (zero double-counting)
                </h4>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">Optimization lever</th>
                        <th className="px-3 py-2.5 font-medium text-right">Before</th>
                        <th className="px-3 py-2.5 font-medium text-right">Savings</th>
                        <th className="px-3 py-2.5 font-medium text-right">After</th>
                        <th className="px-3 py-2.5 font-medium">Rationale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {wl.steps.map((step) => (
                        <tr key={step.lever}>
                          <td className="px-3 py-2.5 font-medium whitespace-nowrap">
                            {step.label}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                            {formatCurrency(step.costBefore)}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                            {step.savings > 0 ? `-${formatCurrency(step.savings)}` : "$0.00"}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums font-medium">
                            {formatCurrency(step.costAfter)}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground max-w-md">
                            {step.explanation}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Explicit methodology assumptions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Methodology &amp; explicit assumptions</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            {result.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function KpiCell({
  label,
  value,
  sublabel,
  highlight = false,
}: {
  label: string;
  value: string;
  sublabel: string;
  highlight?: boolean;
}) {
  return (
    <div className="p-5 sm:p-6">
      <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </div>
      <div
        className={`mt-2 font-mono text-2xl font-semibold tracking-[-0.02em] tabular-nums sm:text-[1.75rem] ${
          highlight ? "text-[#0d6e4e] dark:text-[#22a378]" : "text-foreground"
        }`}
      >
        {value}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{sublabel}</div>
    </div>
  );
}
