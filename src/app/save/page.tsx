"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { optimizePortfolio } from "@/lib/cost-engine";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useWorkloads } from "@/components/workload-context";
import { SaveReportForm } from "@/components/save-report-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SaveReportPage() {
  const { workloads, includeCommittedCapacity } = useWorkloads();
  const result = React.useMemo(
    () => optimizePortfolio(workloads, { includeCommittedCapacity }),
    [workloads, includeCommittedCapacity]
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link href="/results">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to results
        </Link>
      </Button>

      <div className="mb-6">
        <Badge variant="outline" className="mb-2">
          Save &amp; Email Report
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight">Save your optimization report</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Current estimate:{" "}
          <strong className="text-foreground">
            {formatCurrency(result.currentMonthlySpend)}/mo
          </strong>{" "}
          → Optimized:{" "}
          <strong className="text-emerald-700 dark:text-emerald-400">
            {formatCurrency(result.optimizedMonthlySpend)}/mo
          </strong>{" "}
          (save {formatCurrency(result.monthlySavings)}/mo,{" "}
          {formatPercent(result.savingsPct)}).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Where should we send your link?</CardTitle>
          <CardDescription>
            No account required. We store your report securely and email you the unique
            shareable URL. Optional company fields stay strictly private.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SaveReportForm
            workloads={workloads}
            includeCommittedCapacity={includeCommittedCapacity}
          />
        </CardContent>
      </Card>
    </div>
  );
}
