"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { optimizeWorkload } from "@/lib/cost-engine";
import { getModelById } from "@/lib/model-catalogue";
import type { ProviderId, TaskType, WorkloadLine } from "@/lib/types";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { useWorkloads } from "./workload-context";
import { Button } from "./ui/button";

const QUICK_MODELS: Array<{
  id: string;
  provider: ProviderId;
  label: string;
  task: TaskType;
}> = [
  { id: "gpt-4o", provider: "openai", label: "GPT-4o", task: "chat" },
  { id: "claude-opus-5-5", provider: "anthropic", label: "Claude Opus", task: "chat" },
  { id: "claude-sonnet-5-5", provider: "anthropic", label: "Claude Sonnet", task: "classification" },
  { id: "gemini-2.5-pro", provider: "google", label: "Gemini 2.5 Pro", task: "rag" },
];

export function HeroEstimator() {
  const router = useRouter();
  const { setWorkloads } = useWorkloads();
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [requestsK, setRequestsK] = React.useState(120);
  const [cachePct, setCachePct] = React.useState(50);
  const [batchPct, setBatchPct] = React.useState(20);

  const selected = QUICK_MODELS[selectedIdx];
  const modelMeta = getModelById(selected.id);

  const workload: WorkloadLine = React.useMemo(
    () => ({
      id: "hero-sim",
      name: `${selected.label} Production Workload`,
      provider: selected.provider,
      modelId: selected.id,
      requestsPerMonth: requestsK * 1000,
      avgInputTokens: 1600,
      avgOutputTokens: 350,
      taskType: selected.task,
      qualityRequirement: "good_enough",
      repeatedPrefixPct: cachePct,
      batchEligiblePct: batchPct,
      smartRoutingPct: 30,
    }),
    [selected, requestsK, cachePct, batchPct]
  );

  const result = React.useMemo(
    () => optimizeWorkload(workload, { includeCommittedCapacity: true }),
    [workload]
  );

  const savedRatio =
    result.currentMonthlySpend > 0
      ? Math.min(100, (result.optimizedMonthlySpend / result.currentMonthlySpend) * 100)
      : 100;

  function openInCalculator() {
    setWorkloads([workload]);
    router.push("/calculator");
  }

  return (
    <div className="rounded-lg border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          Interactive Estimator
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          1.6k in / 350 out tokens
        </span>
      </div>

      {/* Model selector tabs */}
      <div className="border-b border-border px-5 py-3.5">
        <div className="mb-2 text-[11px] font-medium text-muted-foreground">
          Current model
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {QUICK_MODELS.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                idx === selectedIdx
                  ? "border-foreground bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground hover:border-foreground/30"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-4 border-b border-border px-5 py-4">
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Monthly requests</span>
            <span className="font-mono font-medium tabular-nums text-foreground">
              {formatNumber(requestsK * 1000)}
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={500}
            step={10}
            value={requestsK}
            onChange={(e) => setRequestsK(Number(e.target.value))}
            aria-label="Monthly requests in thousands"
            className="meter-slider w-full"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Repeated prefix</span>
              <span className="font-mono font-medium tabular-nums">{cachePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={5}
              value={cachePct}
              onChange={(e) => setCachePct(Number(e.target.value))}
              aria-label="Repeated prefix percentage"
              className="meter-slider w-full"
            />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Batch eligible</span>
              <span className="font-mono font-medium tabular-nums">{batchPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={batchPct}
              onChange={(e) => setBatchPct(Number(e.target.value))}
              aria-label="Batch eligible percentage"
              className="meter-slider w-full"
            />
          </div>
        </div>
      </div>

      {/* Output readout */}
      <div className="px-5 py-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium text-muted-foreground">
              Estimated monthly savings
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-[-0.03em] tabular-nums text-[#0d6e4e] dark:text-[#22a378]">
              {formatCurrency(result.monthlySavings)}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">/mo</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-medium text-muted-foreground">Reduction</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
              {formatPercent(result.savingsPct)}
            </div>
          </div>
        </div>

        {/* Visual bar comparing current vs optimized */}
        <div className="mt-4 space-y-2">
          <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
            <span>{modelMeta?.displayName} baseline</span>
            <span className="tabular-nums text-foreground">
              {formatCurrency(result.currentMonthlySpend)}/mo
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full w-full bg-foreground/20" />
          </div>

          <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
            <span>
              Optimized ({result.recommendedModel?.displayName})
            </span>
            <span className="tabular-nums font-medium text-[#0d6e4e] dark:text-[#22a378]">
              {formatCurrency(result.optimizedMonthlySpend)}/mo
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-[#0d6e4e] transition-all duration-300 dark:bg-[#22a378]"
              style={{ width: `${Math.max(4, savedRatio)}%` }}
            />
          </div>
        </div>

        <Button
          type="button"
          onClick={openInCalculator}
          variant="outline"
          size="sm"
          className="mt-5 w-full justify-between"
        >
          <span>Customize with your exact token counts</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
