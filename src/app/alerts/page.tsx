"use client";

import * as React from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";
import { MODEL_CATALOGUE, PROVIDER_META } from "@/lib/model-catalogue";
import type { ProviderId } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/fields";

export default function PriceAlertsPage() {
  const [email, setEmail] = React.useState("");
  const [provider, setProvider] = React.useState<string>("");
  const [modelId, setModelId] = React.useState<string>("");
  const [targetSavingsPct, setTargetSavingsPct] = React.useState(20);
  const [website, setWebsite] = React.useState(""); // honeypot
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const filteredModels = provider
    ? MODEL_CATALOGUE.filter((m) => m.provider === provider)
    : MODEL_CATALOGUE;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          provider,
          modelId,
          targetSavingsPct,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not subscribe right now.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error while subscribing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <Badge variant="info" className="mb-2 gap-1">
          <BellRing className="h-3 w-3" aria-hidden="true" />
          Price-Drop Notifications
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight">Get notified when LLM prices fall</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Already on an efficient stack? Subscribe to be alerted when providers cut token
          rates, expand prompt caching, or release cheaper frontier-equivalent models.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configure your alert</CardTitle>
          <CardDescription>
            Zero spam. We only email when verified official pricing crosses your threshold.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {done ? (
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-800 dark:bg-emerald-950/30">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold text-foreground">You&apos;re subscribed</p>
                <p className="mt-1 text-muted-foreground">
                  We registered price-drop alerts for <strong>{email}</strong>. You can close
                  this page safely.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="alert-email">Email address</Label>
                <Input
                  id="alert-email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="alert-provider">Provider filter (optional)</Label>
                  <Select
                    id="alert-provider"
                    value={provider}
                    onChange={(e) => {
                      setProvider(e.target.value);
                      setModelId("");
                    }}
                  >
                    <option value="">All providers</option>
                    {(Object.keys(PROVIDER_META) as ProviderId[]).map((pid) => (
                      <option key={pid} value={pid}>
                        {PROVIDER_META[pid].name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="alert-model">Specific model (optional)</Label>
                  <Select
                    id="alert-model"
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                  >
                    <option value="">Any model</option>
                    {filteredModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alert-threshold">Minimum price drop threshold (%)</Label>
                <Input
                  id="alert-threshold"
                  type="number"
                  min={5}
                  max={90}
                  value={targetSavingsPct}
                  onChange={(e) =>
                    setTargetSavingsPct(
                      Math.min(90, Math.max(5, Number(e.target.value) || 20))
                    )
                  }
                  className="max-w-[160px] tabular-nums"
                />
              </div>

              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <Button type="submit" variant="accent" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Subscribing...
                  </>
                ) : (
                  <>
                    <BellRing className="h-4 w-4" aria-hidden="true" />
                    Subscribe to alerts
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
