"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { useWorkloads } from "@/components/workload-context";
import { WorkloadEditor } from "@/components/workload-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function ReviewPage() {
  const {
    workloads,
    intakeSummaryNote,
    addWorkload,
    updateWorkload,
    removeWorkload,
  } = useWorkloads();

  const totalInferred = workloads.reduce(
    (sum, w) => sum + (w.inferredFields?.length ?? 0),
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <Badge variant="warning" className="mb-2 gap-1">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Step 2 · Review &amp; Verify Workloads
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">Editable Workload Review</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Double-check every extracted or entered field before generating your cost report.
            {totalInferred > 0 &&
              ` Fields marked "inferred" (${totalInferred}) were estimated when omitted from your description.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/intake">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Intake
            </Link>
          </Button>
          <Button asChild variant="accent">
            <Link href="/results">
              Run Cost Engine
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {intakeSummaryNote && (
        <div className="mt-6 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-200">
          <strong>AI intake note:</strong> {intakeSummaryNote}
        </div>
      )}

      <div className="mt-6">
        <WorkloadEditor
          workloads={workloads}
          onAdd={addWorkload}
          onUpdate={updateWorkload}
          onRemove={removeWorkload}
          highlightInferred
        />
      </div>

      <div className="mt-8 flex items-center justify-end gap-3 border-t border-border pt-6">
        <Button asChild variant="outline">
          <Link href="/calculator">Open full calculator</Link>
        </Button>
        <Button asChild size="lg" variant="accent">
          <Link href="/results">
            View Optimization Results
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
