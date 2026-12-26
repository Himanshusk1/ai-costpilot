import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { TASK_TYPE_META } from "@/lib/model-catalogue";
import { serializePublicReport } from "@/lib/public-report";
import { getReportById } from "@/lib/storage";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { CopyLinkButton } from "@/components/copy-link-button";
import { PrintReportButton } from "@/components/print-report-button";
import { SavingsChart } from "@/components/savings-chart";
import { getOwnedReportMeta } from "@/lib/saas-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getReportById(id);
  if (!record) {
    return {
      title: "Report Not Found",
      description: "This LLM cost report does not exist or has been removed.",
    };
  }

  const pub = serializePublicReport(record);
  const title = `Save ${formatCurrency(pub.result.monthlySavings)}/mo (${formatPercent(pub.result.savingsPct)}) — ${pub.title}`;
  const description = `Current LLM spend: ${formatCurrency(pub.result.currentMonthlySpend)}/mo → Optimized: ${formatCurrency(pub.result.optimizedMonthlySpend)}/mo across ${pub.workloads.length} workload(s).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meta = getOwnedReportMeta(id);
  if (meta && !meta.isPublic) {
    notFound();
  }
  const record = await getReportById(id);
  if (!record) {
    notFound();
  }

  // Explicitly strip all private lead metadata before rendering
  const report = serializePublicReport(record);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  const shareUrl = `${baseUrl}/report/${report.id}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="success">Public Shareable Report</Badge>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Email &amp; company details removed
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{report.title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Generated {new Date(report.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}{" "}
            · Report ID <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{report.id}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <PrintReportButton />
          <CopyLinkButton url={shareUrl} label="Copy link" />
          <Button asChild size="sm" variant="accent">
            <Link href="/calculator">
              Model your own stack
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Ledger Summary */}
      <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5 sm:p-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Current monthly spend
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {formatCurrency(report.result.currentMonthlySpend)}
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Optimized monthly spend
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0d6e4e] dark:text-[#22a378]">
            {formatCurrency(report.result.optimizedMonthlySpend)}
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Monthly savings
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0d6e4e] dark:text-[#22a378]">
            {formatCurrency(report.result.monthlySavings)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatPercent(report.result.savingsPct)} reduction
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            Annualized savings
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">
            {formatCurrency(report.result.annualSavings)}
          </div>
        </div>
      </div>

      {/* Savings Breakdown Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Optimization breakdown</CardTitle>
          <CardDescription>
            Sequential, non-double-counted savings levers verified against official provider
            list pricing ({report.result.pricingVerifiedDate}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SavingsChart
            leverSavings={report.result.leverSavings}
            currentMonthlySpend={report.result.currentMonthlySpend}
            optimizedMonthlySpend={report.result.optimizedMonthlySpend}
          />
        </CardContent>
      </Card>

      {/* Workloads Table */}
      <Card>
        <CardHeader>
          <CardTitle>Analyzed workloads</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Workload</th>
                  <th className="px-4 py-2.5">Task</th>
                  <th className="px-4 py-2.5 text-right">Volume / mo</th>
                  <th className="px-4 py-2.5">Current → Recommended</th>
                  <th className="px-4 py-2.5 text-right">Current</th>
                  <th className="px-4 py-2.5 text-right">Optimized</th>
                  <th className="px-4 py-2.5 text-right">Savings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.result.workloads.map((wl) => (
                  <tr key={wl.workloadId}>
                    <td className="px-4 py-3 font-medium">{wl.workloadName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {TASK_TYPE_META[wl.taskType].label}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(wl.requestsPerMonth)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="text-muted-foreground">
                        {wl.currentModel?.displayName ?? "—"}
                      </span>{" "}
                      →{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {wl.recommendedModel?.displayName ?? "—"}
                      </strong>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(wl.currentMonthlySpend)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(wl.optimizedMonthlySpend)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      -{formatCurrency(wl.monthlySavings)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
