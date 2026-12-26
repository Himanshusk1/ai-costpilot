"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Loader2, Mail, ShieldCheck } from "lucide-react";
import { SPEND_BAND_LABELS } from "@/lib/schemas";
import type { WorkloadLine } from "@/lib/types";
import { CopyLinkButton } from "./copy-link-button";
import { Button } from "./ui/button";
import { Input, Label, Select } from "./ui/fields";

interface SaveReportFormProps {
  workloads: WorkloadLine[];
  includeCommittedCapacity: boolean;
  onSaved?: (reportUrl: string) => void;
}

export function SaveReportForm({
  workloads,
  includeCommittedCapacity,
  onSaved,
}: SaveReportFormProps) {
  const [email, setEmail] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [jobRole, setJobRole] = React.useState("");
  const [monthlySpendBand, setMonthlySpendBand] = React.useState("");
  const [website, setWebsite] = React.useState(""); // honeypot
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState<{
    reportUrl: string;
    reportPath: string;
    emailSent: boolean;
    persistence: "supabase" | "memory";
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          email: email.trim(),
          companyName: companyName.trim(),
          jobRole: jobRole.trim(),
          monthlySpendBand,
          website,
          workloads,
          includeCommittedCapacity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save your report.");
        return;
      }
      setSaved({
        reportUrl: data.reportUrl,
        reportPath: data.reportPath,
        emailSent: Boolean(data.emailSent),
        persistence: data.persistence,
      });
      onSaved?.(data.reportUrl);
    } catch {
      setError("Network error while saving report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (saved) {
    return (
      <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-1">
            <h4 className="font-semibold text-foreground">Report saved &amp; link generated</h4>
            <p className="text-sm text-muted-foreground">
              {saved.emailSent
                ? `We emailed the link to ${email}.`
                : `Your shareable report is ready below. (Email delivery is skipped when RESEND_API_KEY is unset.)`}
            </p>
            {saved.persistence === "memory" && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Running in local memory fallback (configure Supabase env vars for permanent PostgreSQL storage).
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2.5">
          <code className="flex-1 truncate text-xs text-foreground">{saved.reportUrl}</code>
          <CopyLinkButton url={saved.reportUrl} />
          <Button asChild size="sm" variant="default">
            <Link href={saved.reportPath}>
              Open report
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="report-email">Work email (required to save &amp; email link)</Label>
          <Input
            id="report-email"
            type="email"
            required
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="report-title">Report title (optional)</Label>
          <Input
            id="report-title"
            placeholder="e.g. Q1 LLM Infrastructure Cost Audit"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="report-company">Company name (optional)</Label>
          <Input
            id="report-company"
            placeholder="Acme Inc."
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="report-role">Job role (optional)</Label>
          <Input
            id="report-role"
            placeholder="CTO / Engineering Manager"
            value={jobRole}
            onChange={(e) => setJobRole(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="report-spend-band">Monthly LLM spend band (optional)</Label>
          <Select
            id="report-spend-band"
            value={monthlySpendBand}
            onChange={(e) => setMonthlySpendBand(e.target.value)}
          >
            <option value="">Prefer not to say</option>
            {Object.entries(SPEND_BAND_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        {/* Honeypot anti-bot field */}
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
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          Email &amp; company name are stripped from public share links.
        </p>
        <Button type="submit" variant="accent" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving report...
            </>
          ) : (
            <>
              <Mail className="h-4 w-4" aria-hidden="true" />
              Save &amp; email report
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
