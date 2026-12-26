"use client";

import * as React from "react";
import { Trash2, Plus, Sparkles, Info } from "lucide-react";
import {
  PROVIDER_META,
  QUALITY_REQUIREMENT_META,
  TASK_TYPE_META,
  getModelsByProvider,
} from "@/lib/model-catalogue";
import { calculateBaseMonthlySpend } from "@/lib/cost-engine";
import { createEmptyWorkloadLine } from "@/lib/sample-workloads";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";
import { formatCurrency, formatPricePerMillion } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader } from "./ui/card";
import { Input, Label, Select } from "./ui/fields";

interface WorkloadEditorProps {
  workloads: WorkloadLine[];
  onAdd: (line: WorkloadLine) => void;
  onUpdate: (id: string, patch: Partial<WorkloadLine>) => void;
  onRemove: (id: string) => void;
  highlightInferred?: boolean;
}

const PROVIDER_IDS = Object.keys(PROVIDER_META) as ProviderId[];
const TASK_TYPES = Object.keys(TASK_TYPE_META) as TaskType[];
const QUALITY_REQS = Object.keys(QUALITY_REQUIREMENT_META) as QualityRequirement[];

export function WorkloadEditor({
  workloads,
  onAdd,
  onUpdate,
  onRemove,
  highlightInferred = false,
}: WorkloadEditorProps) {
  function isInferred(line: WorkloadLine, field: string) {
    return highlightInferred && line.inferredFields?.includes(field);
  }

  return (
    <div className="space-y-4">
      {workloads.map((line, idx) => {
        const providerModels = getModelsByProvider(line.provider);
        const selectedModel =
          providerModels.find((m) => m.id === line.modelId) ?? providerModels[0];
        const baselineDecimal = selectedModel
          ? calculateBaseMonthlySpend(
              selectedModel,
              line.requestsPerMonth,
              line.avgInputTokens,
              line.avgOutputTokens
            )
          : null;
        const baselineCost = baselineDecimal ? baselineDecimal.toNumber() : 0;

        return (
          <Card key={line.id} className="overflow-hidden">
            <CardHeader className="border-b border-border/70 bg-muted/30 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 items-center gap-2.5 min-w-[200px]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-foreground">
                    {idx + 1}
                  </span>
                  <Input
                    value={line.name}
                    onChange={(e) => onUpdate(line.id, { name: e.target.value })}
                    aria-label={`Workload ${idx + 1} name`}
                    className="h-9 max-w-sm bg-card font-medium"
                  />
                  {highlightInferred && line.inferredFields && line.inferredFields.length > 0 && (
                    <Badge variant="warning" className="hidden sm:inline-flex gap-1">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {line.inferredFields.length} inferred
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      List-price est.
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-foreground">
                      {formatCurrency(baselineCost)}/mo
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={workloads.length <= 1}
                    onClick={() => onRemove(line.id)}
                    aria-label={`Delete ${line.name}`}
                    className="text-muted-foreground hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`provider-${line.id}`}>AI Provider</Label>
                    {isInferred(line, "provider") && <InferredDot />}
                  </div>
                  <Select
                    id={`provider-${line.id}`}
                    value={line.provider}
                    onChange={(e) => {
                      const nextProvider = e.target.value as ProviderId;
                      const firstModel = getModelsByProvider(nextProvider)[0];
                      onUpdate(line.id, {
                        provider: nextProvider,
                        modelId: firstModel?.id ?? "",
                      });
                    }}
                  >
                    {PROVIDER_IDS.map((pid) => (
                      <option key={pid} value={pid}>
                        {PROVIDER_META[pid].name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`model-${line.id}`}>Current Model</Label>
                    {isInferred(line, "modelId") && <InferredDot />}
                  </div>
                  <Select
                    id={`model-${line.id}`}
                    value={selectedModel?.id ?? ""}
                    onChange={(e) => onUpdate(line.id, { modelId: e.target.value })}
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName} ({formatPricePerMillion(m.pricing.inputPerMillion)} /{" "}
                        {formatPricePerMillion(m.pricing.outputPerMillion)})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`task-${line.id}`}>Task Type</Label>
                    {isInferred(line, "taskType") && <InferredDot />}
                  </div>
                  <Select
                    id={`task-${line.id}`}
                    value={line.taskType}
                    onChange={(e) =>
                      onUpdate(line.id, { taskType: e.target.value as TaskType })
                    }
                  >
                    {TASK_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TASK_TYPE_META[t].label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`quality-${line.id}`}>Quality Requirement</Label>
                    {isInferred(line, "qualityRequirement") && <InferredDot />}
                  </div>
                  <Select
                    id={`quality-${line.id}`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      onUpdate(line.id, {
                        qualityRequirement: e.target.value as QualityRequirement,
                      })
                    }
                  >
                    {QUALITY_REQS.map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_REQUIREMENT_META[q].label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`reqs-${line.id}`}>Requests / month</Label>
                    {isInferred(line, "requestsPerMonth") && <InferredDot />}
                  </div>
                  <Input
                    id={`reqs-${line.id}`}
                    type="number"
                    min={0}
                    step={1000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      onUpdate(line.id, {
                        requestsPerMonth: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`in-${line.id}`}>Avg input tokens / req</Label>
                    {isInferred(line, "avgInputTokens") && <InferredDot />}
                  </div>
                  <Input
                    id={`in-${line.id}`}
                    type="number"
                    min={0}
                    step={50}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      onUpdate(line.id, {
                        avgInputTokens: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`out-${line.id}`}>Avg output tokens / req</Label>
                    {isInferred(line, "avgOutputTokens") && <InferredDot />}
                  </div>
                  <Input
                    id={`out-${line.id}`}
                    type="number"
                    min={0}
                    step={25}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      onUpdate(line.id, {
                        avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`cache-${line.id}`} title="Percentage of input tokens that repeat across requests">
                      Cache %
                    </Label>
                    <Input
                      id={`cache-${line.id}`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.repeatedPrefixPct}
                      onChange={(e) =>
                        onUpdate(line.id, {
                          repeatedPrefixPct: Math.min(
                            100,
                            Math.max(0, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="px-2 tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`batch-${line.id}`} title="Percentage of requests eligible for async 24h batch pricing">
                      Batch %
                    </Label>
                    <Input
                      id={`batch-${line.id}`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.batchEligiblePct}
                      onChange={(e) =>
                        onUpdate(line.id, {
                          batchEligiblePct: Math.min(
                            100,
                            Math.max(0, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="px-2 tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`route-${line.id}`} title="Percentage of simple real-time requests eligible to route to a smaller model">
                      Route %
                    </Label>
                    <Input
                      id={`route-${line.id}`}
                      type="number"
                      min={0}
                      max={100}
                      value={line.smartRoutingPct}
                      onChange={(e) =>
                        onUpdate(line.id, {
                          smartRoutingPct: Math.min(
                            100,
                            Math.max(0, Number(e.target.value) || 0)
                          ),
                        })
                      }
                      className="px-2 tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {selectedModel && (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    <strong className="text-foreground">{selectedModel.hostLabel}</strong>
                  </span>
                  <span>
                    Context: {(selectedModel.contextWindow / 1000).toLocaleString()}K
                  </span>
                  <span>
                    Cache read:{" "}
                    {formatPricePerMillion(selectedModel.pricing.cacheReadPerMillion)}/1M
                  </span>
                  <span>
                    Batch:{" "}
                    {selectedModel.pricing.batchDiscountFraction
                      ? `${Math.round(selectedModel.pricing.batchDiscountFraction * 100)}% off${selectedModel.pricing.batchStacksWithCache ? " (stackable)" : " (non-stacking)"}`
                      : "Not listed"}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      <div className="flex justify-start">
        <Button
          type="button"
          variant="outline"
          onClick={() => onAdd(createEmptyWorkloadLine(workloads.length + 1))}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add workload line
        </Button>
      </div>
    </div>
  );
}

function InferredDot() {
  return (
    <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
      inferred
    </span>
  );
}
