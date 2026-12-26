"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/fields";

interface AlertItem {
  id: string;
  name: string;
  monthlyBudgetUsd: number;
  thresholds: number[];
  enabled: boolean;
}

interface AlertEvent {
  id: string;
  thresholdPct: number;
  spendUsd: number;
  budgetUsd: number;
  monthKey: string;
  triggeredAt: string;
}

export default function DashboardAlertsPage() {
  const [alerts, setAlerts] = React.useState<AlertItem[]>([]);
  const [events, setEvents] = React.useState<AlertEvent[]>([]);
  const [canConfigure, setCanConfigure] = React.useState(false);
  const [name, setName] = React.useState("");
  const [budget, setBudget] = React.useState(500);
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/budget-alerts");
    if (res.ok) {
      const json = await res.json();
      setAlerts(json.alerts ?? []);
      setEvents(json.events ?? []);
      setCanConfigure(Boolean(json.canConfigure));
    }
  }, []);

  React.useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/budget-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        monthlyBudgetUsd: budget,
        thresholds: [50, 75, 90, 100],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Could not create alert.");
      return;
    }
    setName("");
    setMsg("Budget alert saved.");
    await load();
  }

  async function toggleAlert(id: string, enabled: boolean) {
    await fetch("/api/budget-alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">Budget Alerts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Get notified when imported CSV spend crosses 50%, 75%, 90%, or 100% of your monthly
          budget.
        </p>
      </div>

      {!canConfigure && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <span>Budget alerts require the Starter plan (₹499/mo) or higher.</span>
          <Button asChild size="sm" variant="outline">
            <Link href="/pricing">View plans</Link>
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Add monthly budget alert</CardTitle>
          <CardDescription>
            Evaluated honestly against imported CSV usage records (not live provider polling).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <Label htmlFor="a-name">Alert name</Label>
              <Input
                id="a-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Monthly OpenAI Cap"
              />
            </div>
            <div className="w-40 space-y-1.5">
              <Label htmlFor="a-budget">Budget (USD / mo)</Label>
              <Input
                id="a-budget"
                type="number"
                min={1}
                required
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value) || 0)}
              />
            </div>
            <Button type="submit" variant="accent">
              Create alert
            </Button>
          </form>
          {msg && <p className="mt-3 text-xs text-muted-foreground">{msg}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configured alerts</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border text-sm">
          {alerts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No alerts configured yet.</p>
          ) : (
            alerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-3">
                <div>
                  <span className="font-medium">{a.name}</span>
                  <span className="ml-2 font-mono text-xs text-muted-foreground">
                    ${a.monthlyBudgetUsd}/mo · {a.thresholds.join("%, ")}%
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleAlert(a.id, !a.enabled)}
                >
                  {a.enabled ? "Disable" : "Enable"}
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Alert history</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border text-xs font-mono">
          {events.length === 0 ? (
            <p className="text-muted-foreground font-sans">No threshold events triggered yet.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="flex justify-between py-2">
                <span>
                  {ev.monthKey} · crossed {ev.thresholdPct}%
                </span>
                <span>
                  ${ev.spendUsd} / ${ev.budgetUsd}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
