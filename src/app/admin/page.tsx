"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, ShieldAlert } from "lucide-react";
import { formatInr } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminOverview {
  totalUsers: number;
  activePaidSubscriptions: number;
  planBreakdown: Record<string, number>;
  verifiedRevenueInr: number;
  verifiedRevenueUsd: number;
  totalCsvImports: number;
  totalOwnedReports: number;
  totalWorkspaces: number;
  persistenceMode: string;
  recentRegistrations: Array<{ id: string; name: string; role: string; createdAt: string }>;
  recentErrors: Array<{ at: string; route: string; message: string }>;
}

export default function AdminPage() {
  const [data, setData] = React.useState<AdminOverview | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) setError(json.error || "Access denied.");
        else setData(json);
      })
      .catch(() => setError("Failed to load admin overview."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Checking admin privileges...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold">Admin access required</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/dashboard">Return to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div className="border-b border-border pb-5">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          Administrator Area · {data.persistenceMode}
        </span>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em]">Platform Overview</h1>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase text-muted-foreground">Users</div>
          <div className="mt-2 font-mono text-2xl font-semibold">{data.totalUsers}</div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase text-muted-foreground">
            Active Paid Subs
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold">
            {data.activePaidSubscriptions}
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase text-muted-foreground">
            Verified Revenue (INR)
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0d6e4e] dark:text-[#22a378]">
            {formatInr(data.verifiedRevenueInr)}
          </div>
        </div>
        <div className="p-5">
          <div className="font-mono text-[11px] uppercase text-muted-foreground">
            CSV Imports / Reports
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold">
            {data.totalCsvImports} / {data.totalOwnedReports}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Plan breakdown</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-sm font-mono">
            {Object.entries(data.planBreakdown).map(([plan, count]) => (
              <div key={plan} className="flex justify-between py-2.5">
                <span className="capitalize">{plan}</span>
                <span>{count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent registrations (no PII exposed)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs font-mono">
            {data.recentRegistrations.length === 0 ? (
              <p className="text-muted-foreground">No registrations yet.</p>
            ) : (
              data.recentRegistrations.map((u) => (
                <div key={u.id} className="flex justify-between py-2">
                  <span>
                    {u.name} ({u.role})
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
