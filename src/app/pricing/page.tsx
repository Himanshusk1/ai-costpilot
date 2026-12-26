"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { PLAN_LIST, formatInr, type PlanId } from "@/lib/plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PricingPage() {
  const router = useRouter();
  const [provider, setProvider] = React.useState<"razorpay" | "stripe">("razorpay");
  const [loadingPlan, setLoadingPlan] = React.useState<PlanId | null>(null);
  const [notice, setNotice] = React.useState<{ type: "info" | "error"; text: string } | null>(
    null
  );

  async function handleCheckout(planId: PlanId) {
    if (planId === "free") return;
    setNotice(null);
    setLoadingPlan(planId);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, provider }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push("/auth/signup?next=/pricing");
        return;
      }
      if (!res.ok) {
        setNotice({
          type: "info",
          text:
            data.error ||
            "Payment gateway is not configured yet. The free calculator and account tools remain available.",
        });
        return;
      }
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      setNotice({
        type: "info",
        text: `Checkout order initialized (${data.providerOrderId}) for ${data.currency} ${data.amount}. Subscription activates only after verified webhook confirmation.`,
      });
    } catch {
      setNotice({
        type: "error",
        text: "Network error starting checkout. Please try again.",
      });
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
            Pricing &amp; Plans
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Start free. Upgrade when you track spend every month.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The core LLM cost calculator is free forever with no login required. Paid plans add
            persistent workspaces, CSV usage monitoring, budget alerts, and white-label client
            reports.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-border bg-muted/50 p-1">
          <button
            type="button"
            onClick={() => setProvider("razorpay")}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              provider === "razorpay"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            India (INR · Razorpay)
          </button>
          <button
            type="button"
            onClick={() => setProvider("stripe")}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              provider === "stripe"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            International (USD · Stripe)
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`mt-6 rounded-lg border px-4 py-3 text-sm ${
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        {PLAN_LIST.map((plan) => {
          const priceDisplay =
            provider === "razorpay"
              ? formatInr(plan.monthlyPriceInr)
              : `$${plan.monthlyPriceUsd}`;
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-lg border bg-card p-6 ${
                plan.recommended
                  ? "border-foreground ring-1 ring-foreground/10"
                  : "border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold tracking-[-0.01em]">{plan.name}</h2>
                {plan.recommended && <Badge variant="success">Popular</Badge>}
              </div>
              <p className="mt-2 min-h-[40px] text-xs leading-relaxed text-muted-foreground">
                {plan.tagline}
              </p>

              <div className="mt-5 flex items-baseline gap-1">
                <span className="font-mono text-3xl font-semibold tracking-[-0.02em] tabular-nums">
                  {priceDisplay}
                </span>
                <span className="text-xs text-muted-foreground">/ month</span>
              </div>

              <div className="mt-6">
                {plan.id === "free" ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/calculator">Use Free Calculator</Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant={plan.recommended ? "accent" : "default"}
                    className="w-full"
                    disabled={loadingPlan === plan.id}
                    onClick={() => handleCheckout(plan.id)}
                  >
                    {loadingPlan === plan.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Connecting...
                      </>
                    ) : (
                      `Choose ${plan.name}`
                    )}
                  </Button>
                )}
              </div>

              <ul className="mt-6 flex-1 space-y-2.5 border-t border-border pt-5 text-xs text-muted-foreground">
                {plan.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d6e4e] dark:text-[#22a378]"
                      aria-hidden="true"
                    />
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex flex-col items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 px-5 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#0d6e4e] dark:text-[#22a378]" />
          Subscriptions activate strictly via verified server-side payment webhooks — never
          from frontend redirects.
        </span>
        <Link href="/auth/signup" className="font-medium text-foreground underline">
          Create a free account →
        </Link>
      </div>
    </div>
  );
}
