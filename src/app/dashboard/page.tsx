"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, FileSpreadsheet, Loader2 } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface DashboardOverviewData {
  dataSourceNotice: string;
  healthScore?: {
    score: number;
    grade: string;
    methodologyNote: string;
    factors: Array<{ label: string; earned: number; max: number; reason: string }>;
  };
  metrics: {
    currentMonthSpendUsd: number;
    previousMonthSpendUsd: number;
    estimatedAnnualSpendUsd: number;
    totalRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    modelledSavingsMonthlyUsd: number;
  };
  charts: {
    byProvider: Array<{ provider: string; costUsd: number }>;
    byModel: Array<{ model: string; costUsd: number }>;
    monthlyTrend: Array<{ month: string; costUsd: number }>;
    byWorkspace: Array<{ workspaceId: string; workspaceName: string; costUsd: number }>;
  };
  reports: Array<{
    id: string;
    title: string;
    currentMonthlySpend: number;
    monthlySavings: number;
    isPublic: boolean;
    createdAt: string;
  }>;
}

export default function DashboardOverviewPage() {
  const [data, setData] = React.useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function toggleReportShare(id: string, isPublic: boolean) {
    await fetch(`/api/reports/${encodeURIComponent(id)}/visibility`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic }),
    });
    await load();
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading workspace overview...
      </div>
    );
  }

  if (!data) {
    return (
      <p className="py-12 text-sm text-muted-foreground">
        Could not load dashboard metrics. Please refresh the page.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em]">Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track imported LLM usage separately from modelled optimization estimates.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/imports">
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Import CSV
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm">
            <Link href="/calculator">
              New Estimate
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="rounded-md border border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
        <strong className="text-foreground">Data transparency:</strong>{" "}
        {data.dataSourceNotice}
      </div>

      {/* KPI Ledger */}
      <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Current month (Actual)
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {formatCurrency(data.metrics.currentMonthSpendUsd)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Prev: {formatCurrency(data.metrics.previousMonthSpendUsd)}
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Est. annual run-rate
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {formatCurrency(data.metrics.estimatedAnnualSpendUsd)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            12× current imported month
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Imported volume
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {formatNumber(data.metrics.totalRequests)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatNumber(data.metrics.totalInputTokens + data.metrics.totalOutputTokens)}{" "}
            tokens
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Modelled savings (Est.)
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0d6e4e] dark:text-[#22a378]">
            {formatCurrency(data.metrics.modelledSavingsMonthlyUsd)}/mo
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Across {data.reports.length} saved report(s)
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly spend trend (CSV actuals)</CardTitle>
          </CardHeader>
          <CardContent>
            {data.charts.monthlyTrend.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-xs text-muted-foreground">
                  No usage CSVs imported yet.
                </p>
                <Button asChild size="sm" variant="outline">
                  <Link href="/dashboard/imports">Import your first CSV</Link>
                </Button>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-15" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                    <Bar dataKey="costUsd" fill="#0d6e4e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spend by provider</CardTitle>
          </CardHeader>
          <CardContent>
            {data.charts.byProvider.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                No provider spend imported yet.
              </p>
            ) : (
              <div className="divide-y divide-border text-sm">
                {data.charts.byProvider.map((p) => (
                  <div key={p.provider} className="flex justify-between py-2.5">
                    <span className="capitalize font-medium">{p.provider}</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(p.costUsd)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transparent AI Health Score */}
      {data.healthScore && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle>AI Cost Health Score</CardTitle>
              <CardDescription>{data.healthScore.methodologyNote}</CardDescription>
            </div>
            <div className="text-right">
              <div className="font-mono text-3xl font-semibold text-[#1e5eff] dark:text-[#60a5fa] tabular-nums">
                {data.healthScore.score}
                <span className="text-sm font-normal text-muted-foreground">/100</span>
              </div>
              <Badge variant="outline">{data.healthScore.grade}</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.healthScore.factors.map((f) => (
              <div key={f.label} className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex justify-between text-xs font-medium">
                  <span>{f.label}</span>
                  <span className="font-mono text-muted-foreground">
                    {f.earned}/{f.max}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{f.reason}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Saved Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Saved reports</CardTitle>
          <CardDescription>
            View, share, or revoke public access for any report linked to your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.reports.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No saved reports yet. Open the{" "}
              <Link href="/calculator" className="underline text-foreground">
                calculator
              </Link>{" "}
              and click Save &amp; Share Report while signed in.
            </p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {data.reports.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <Link
                      href={`/report/${r.id}`}
                      className="font-medium hover:underline"
                    >
                      {r.title}
                    </Link>
                    <div className="font-mono text-xs text-muted-foreground">
                      Est. savings: {formatCurrency(r.monthlySavings)}/mo ·{" "}
                      {new Date(r.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={r.isPublic ? "success" : "outline"}>
                      {r.isPublic ? "Public" : "Revoked"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleReportShare(r.id, !r.isPublic)}
                    >
                      {r.isPublic ? "Revoke link" : "Re-enable"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
