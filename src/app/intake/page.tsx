"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { MAX_INTAKE_LENGTH } from "@/lib/schemas";
import type { WorkloadLine } from "@/lib/types";
import { useWorkloads } from "@/components/workload-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/fields";

const EXAMPLE_PROMPTS = [
  "We use GPT models for our customer support chatbot. We receive around 40,000 chats monthly and also classify 200,000 tickets every night.",
  "Our engineering team runs Claude Sonnet for PR code reviews (~15,000 requests/mo, 4k input tokens) and Gemini 2.5 Pro for internal docs RAG Q&A (50,000 questions/mo).",
  "We process 500k nightly document summaries on GPT-4o and want the cheapest option that stays good enough.",
];

export default function IntakePage() {
  const router = useRouter();
  const { setWorkloads, setIntakeSummaryNote } = useWorkloads();
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<{
    message: string;
    code?: string;
    fallbackToManual?: boolean;
  } | null>(null);

  const remaining = MAX_INTAKE_LENGTH - description.length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError({
          message:
            data.error ||
            "AI intake could not parse your description. You can continue with manual entry.",
          code: data.code,
          fallbackToManual: true,
        });
        return;
      }

      const extracted: WorkloadLine[] = (data.workloads ?? []).map(
        (w: Omit<WorkloadLine, "id">, idx: number) => ({
          ...w,
          id: `ai-${Date.now()}-${idx}`,
        })
      );

      if (extracted.length === 0) {
        setError({
          message: "No workloads could be identified. Please add more detail or enter manually.",
          fallbackToManual: true,
        });
        return;
      }

      setWorkloads(extracted);
      setIntakeSummaryNote(data.summaryNote || "");
      router.push("/review");
    } catch {
      setError({
        message: "Network error contacting the AI intake endpoint. Please try manual entry.",
        fallbackToManual: true,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          AI-Assisted Intake
        </span>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em]">
          Describe your workload in plain English
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Our server calls OpenAI with strict JSON schema output to extract structured workload
          lines. <strong className="text-foreground">AI never calculates costs</strong> — you
          review and edit every inferred number before our deterministic engine runs.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>What are you running today?</CardTitle>
          <CardDescription>
            Include models, approximate monthly volume, and whether any tasks run asynchronously
            or overnight.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Textarea
                rows={6}
                maxLength={MAX_INTAKE_LENGTH}
                placeholder="e.g. We use GPT models for our customer support chatbot. We receive around 40,000 chats monthly and also classify 200,000 tickets every night."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-label="Plain-English AI workload description"
                className="text-base"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Rate-limited · 15s timeout · Hard $5/day API cap
                </span>
                <span className={remaining < 100 ? "text-amber-600 font-medium" : ""}>
                  {remaining.toLocaleString()} chars left
                </span>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="space-y-2">
                    <p className="font-medium">{error.message}</p>
                    <Button asChild size="sm" variant="outline">
                      <Link href="/calculator">
                        Continue with manual entry
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button asChild type="button" variant="ghost">
                <Link href="/calculator">Skip to manual calculator</Link>
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={loading || description.trim().length < 10}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Extracting workloads...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Extract &amp; Review Workloads
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="mt-8 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Try an example prompt
        </h2>
        <div className="grid grid-cols-1 gap-2.5">
          {EXAMPLE_PROMPTS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setDescription(example)}
              className="rounded-lg border border-border bg-card p-3.5 text-left text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground cursor-pointer"
            >
              &ldquo;{example}&rdquo;
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
