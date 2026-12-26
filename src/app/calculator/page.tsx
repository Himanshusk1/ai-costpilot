"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { optimizePortfolio } from "@/lib/cost-engine";
import { SAMPLE_SCENARIOS } from "@/lib/sample-workloads";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useWorkloads } from "@/components/workload-context";
import { WorkloadEditor } from "@/components/workload-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function CalculatorPage() {
  const {
    workloads,
    includeCommittedCapacity,
    setIncludeCommittedCapacity,
    addWorkload,
    updateWorkload,
    removeWorkload,
    loadScenario,
    resetToDefault,
    hydrated,
  } = useWorkloads();

  const liveResult = React.useMemo(
    () => optimizePortfolio(workloads, { includeCommittedCapacity }),
    [workloads, includeCommittedCapacity]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Workload Calculator
          </span>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em]">
            Model your AI stack
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Add each production workload below. Changes save automatically in your browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/intake">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Use AI Intake
            </Link>
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={resetToDefault}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      {/* Clearly labelled demo scenarios */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground mr-1">
          Load sample scenario:
        </span>
        {SAMPLE_SCENARIOS.map((scenario) => (
          <Button
            key={scenario.id}
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => loadScenario(scenario.id)}
          >
            {scenario.label}
          </Button>
        ))}
      </div>

      {/* Live sticky summary strip */}
      <Card className="mt-6 border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20">
        <CardContent className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
          <div className="grid grid-cols-3 gap-6">
            <div>
              <div className="text-xs text-muted-foreground">Current / mo</div>
              <div className="text-lg font-bold tabular-nums">
                {hydrated ? formatCurrency(liveResult.currentMonthlySpend) : "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Optimized / mo</div>
              <div className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {hydrated ? formatCurrency(liveResult.optimizedMonthlySpend) : "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Est. Savings</div>
              <div className="text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {hydrated
                  ? `${formatCurrency(liveResult.monthlySavings)} (${formatPercent(liveResult.savingsPct)})`
                  : "—"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={includeCommittedCapacity}
                onChange={(e) => setIncludeCommittedCapacity(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-emerald-600"
              />
              Include 20% committed capacity discount
            </label>
            <Button asChild variant="accent">
              <Link href="/results">
                View Results Dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6">
        <WorkloadEditor
          workloads={workloads}
          onAdd={addWorkload}
          onUpdate={updateWorkload}
          onRemove={removeWorkload}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
        <p className="text-xs text-muted-foreground">
          {workloads.length} workload line{workloads.length === 1 ? "" : "s"} · Auto-saved locally
        </p>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/review">Review Details</Link>
          </Button>
          <Button asChild variant="accent">
            <Link href="/results">
              Analyze Optimization Savings
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
