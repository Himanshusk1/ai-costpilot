"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Globe,
  Loader2,
  Mail,
  PlugZap,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { FootprintReport } from "@/lib/discovery-scanner";
import { getSampleFootprintReport } from "@/lib/discovery-sample";
import type { EmailAdapterStatus } from "@/lib/oauth-adapters";
import type { ProviderAdapterInfo } from "@/lib/provider-adapters";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/fields";

type DiscoveryTab = "website" | "email" | "providers";

export function DiscoveryConsole() {
  const [tab, setTab] = React.useState<DiscoveryTab>("website");
  const [url, setUrl] = React.useState("");
  const [scanning, setScanning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [report, setReport] = React.useState<FootprintReport | null>(null);
  const [emailAdapters, setEmailAdapters] = React.useState<EmailAdapterStatus[]>([]);
  const [providerAdapters, setProviderAdapters] = React.useState<ProviderAdapterInfo[]>([]);

  React.useEffect(() => {
    fetch("/api/discovery/status")
      .then((r) => r.json())
      .then((d) => {
        setEmailAdapters(d.emailAdapters ?? []);
        setProviderAdapters(d.providerAdapters ?? []);
      })
      .catch(() => {});
  }, []);

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setScanning(true);
    try {
      const res = await fetch("/api/discovery/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not scan that website.");
        return;
      }
      setReport(json.report);
    } catch {
      setError("Network error running website scan.");
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-muted/50 p-1 print:hidden">
        <button
          type="button"
          onClick={() => setTab("website")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            tab === "website"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          Website Intelligence Scanner
        </button>
        <button
          type="button"
          onClick={() => setTab("email")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            tab === "email"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          Authorized Email Intelligence
        </button>
        <button
          type="button"
          onClick={() => setTab("providers")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            tab === "providers"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <PlugZap className="h-3.5 w-3.5" aria-hidden="true" />
          Connected Providers
        </button>
      </div>

      {/* ── WEBSITE SCANNER ──────────────────────────────────────────────────── */}
      {tab === "website" && (
        <div className="space-y-6">
          <Card className="print:hidden">
            <CardHeader>
              <CardTitle>Public Website Intelligence Scanner</CardTitle>
              <CardDescription>
                Analyze publicly served HTML and up to 3 public JavaScript assets for AI SDK,
                API endpoint, and chatbot signals. SSRF-protected, rate-limited, and never
                executes website scripts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleScan} className="flex flex-col gap-3 sm:flex-row">
                <Input
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://company.com"
                  aria-label="Company website URL"
                  className="flex-1"
                />
                <Button type="submit" variant="accent" disabled={scanning}>
                  {scanning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Scanning...
                    </>
                  ) : (
                    <>
                      <Globe className="h-4 w-4" aria-hidden="true" />
                      Scan Website
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setReport(getSampleFootprintReport());
                  }}
                >
                  Load sample report
                </Button>
              </form>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                Only scan domains you own or are authorized to audit. Localhost, private IPs,
                and cloud metadata endpoints are strictly blocked.
              </p>
            </CardContent>
          </Card>

          {report && (
            <div className="space-y-5 rounded-xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={report.isSampleDemo ? "warning" : "info"}>
                      {report.isSampleDemo ? "Sample Demo Data" : "Live Public Scan"}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      {report.domain} · {report.scriptsInspected} script(s) checked
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em]">
                    AI Company Footprint Report
                  </h2>
                  {report.pageTitle && (
                    <p className="text-xs text-muted-foreground">{report.pageTitle}</p>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="print:hidden"
                  onClick={() => window.print()}
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Download PDF
                </Button>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <strong>Evidence honesty notice:</strong> {report.limitationsNotice}
              </div>

              <div>
                <h3 className="text-sm font-semibold">
                  AI Providers &amp; Tools Detected ({report.findings.length})
                </h3>
                {report.findings.length === 0 ? (
                  <div className="mt-3 rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                    <strong>No public evidence found.</strong> This does not mean the company
                    uses no AI — backend server-side API calls and internal employee tools are
                    not visible in public HTML.
                  </div>
                ) : (
                  <div className="mt-3 divide-y divide-border rounded-lg border border-border">
                    {report.findings.map((f) => (
                      <div key={`${f.id}-${f.evidence}`} className="p-4 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-foreground">
                            {f.service}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={
                                f.evidenceLevel === "confirmed_public_signal"
                                  ? "success"
                                  : "warning"
                              }
                            >
                              {f.evidenceLevel === "confirmed_public_signal"
                                ? "Confirmed public signal"
                                : "Possible integration"}
                            </Badge>
                            <Badge variant="outline">
                              Confidence: {f.confidence}
                            </Badge>
                            <Badge variant="outline">{f.partyType.replace("_", "-")}</Badge>
                          </div>
                        </div>
                        <p className="font-mono text-[11px] text-[#1e5eff] dark:text-[#60a5fa]">
                          {f.evidence} · Method: {f.detectionMethod}
                        </p>
                        <p className="text-xs text-muted-foreground">{f.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Missing information
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-muted-foreground">
                    {report.missingInformation.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Recommended next steps
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-muted-foreground">
                    {report.recommendedNextSteps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 print:hidden">
                <Button asChild size="sm" variant="accent">
                  <Link href="/calculator">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Model exact costs in Optimizer
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href="/dashboard/imports">Import billing CSV</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── EMAIL INTELLIGENCE (OAuth Setup State) ───────────────────────────── */}
      {tab === "email" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {emailAdapters.map((adapter) => (
            <Card key={adapter.provider}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{adapter.displayName}</CardTitle>
                  <Badge variant={adapter.configured ? "success" : "warning"}>
                    {adapter.configured ? "OAuth ready" : "Setup required"}
                  </Badge>
                </div>
                <CardDescription>{adapter.privacySummary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="rounded-md bg-muted/50 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                  Requested scope: {adapter.requestedScopes.join(", ")}
                </div>
                <Button variant="outline" size="sm" disabled={!adapter.configured}>
                  {adapter.configured
                    ? `Connect ${adapter.displayName}`
                    : "Configure OAuth credentials in .env"}
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  We never ask for email passwords. OAuth tokens are encrypted server-side with
                  AES-256-GCM and can be revoked anytime.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── CONNECTED PROVIDERS ──────────────────────────────────────────────── */}
      {tab === "providers" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {providerAdapters.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{p.name}</CardTitle>
                  <Badge variant={p.usageApiSupported ? "info" : "outline"}>
                    {p.usageApiSupported ? "API + CSV" : "CSV Export"}
                  </Badge>
                </div>
                <CardDescription>{p.setupNote}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm" variant="accent">
                  <Link href="/dashboard/imports">Import CSV</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <a href={p.docsUrl} target="_blank" rel="noopener noreferrer">
                    Provider docs
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
