"use client";

import * as React from "react";
import Link from "next/link";
import { formatInr, getPlan } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PaymentItem {
  id: string;
  provider: string;
  planId: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
}

export default function DashboardBillingPage() {
  const [effectivePlan, setEffectivePlan] = React.useState("free");
  const [status, setStatus] = React.useState("active");
  const [payments, setPayments] = React.useState<PaymentItem[]>([]);
  const [configured, setConfigured] = React.useState({ razorpay: false, stripe: false });
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/billing/checkout");
    if (res.ok) {
      const json = await res.json();
      setEffectivePlan(json.effectivePlan ?? "free");
      setStatus(json.subscription?.status ?? "active");
      setPayments(json.payments ?? []);
      if (json.providersConfigured) setConfigured(json.providersConfigured);
    }
  }, []);

  React.useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function handleCancel() {
    setMsg(null);
    const res = await fetch("/api/billing/cancel", { method: "POST" });
    const json = await res.json();
    setMsg(json.message || json.error || "Updated.");
    await load();
  }

  const plan = getPlan(effectivePlan);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your subscription and inspect verified payment records.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {plan.name} plan ({formatInr(plan.monthlyPriceInr)}/mo)
          </CardTitle>
          <CardDescription>
            Status: <strong className="text-foreground">{status}</strong> · Razorpay:{" "}
            {configured.razorpay ? "configured" : "not configured"} · Stripe:{" "}
            {configured.stripe ? "configured" : "not configured"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="accent">
            <Link href="/pricing">Change or Upgrade Plan</Link>
          </Button>
          {plan.id !== "free" && (
            <Button variant="outline" onClick={handleCancel}>
              Cancel Subscription
            </Button>
          )}
          {msg && <p className="w-full text-xs text-muted-foreground">{msg}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Verified payment history</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-xs text-muted-foreground">No verified payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-border font-mono text-xs">
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between py-2.5">
                  <span>
                    {p.planId} · {p.provider} · {p.status}
                  </span>
                  <span>
                    {p.currency} {p.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
