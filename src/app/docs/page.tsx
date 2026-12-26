import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Overview of AI CostPilot's deterministic cost engine, website scanner, CSV import formats, and billing webhooks.",
};

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-8">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">Documentation</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">How AI CostPilot works</h1>
      </div>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">1. Deterministic Optimization Pipeline</h2>
        <p>Every workload runs sequentially through: Baseline → Model downgrade → Prompt caching → Batch pricing (honoring provider stacking rules) → Smart routing (remaining non-batched traffic only) → Optional 20% committed capacity.</p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">2. Supported CSV Import Formats</h2>
        <p>Upload any <code>.csv</code> file (max 2 MB, 5,000 rows) containing columns for <code>date</code>, <code>model</code>, and <code>cost_usd</code> (plus optional <code>provider</code>, <code>requests</code>, <code>input_tokens</code>, <code>output_tokens</code>). OpenAI usage headers like <code>n_context_tokens_total</code> are detected automatically.</p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">3. AI Discovery Scanner Limits</h2>
        <p>Scans only publicly served HTML and up to 3 public JS assets without executing scripts. Evidence is strictly labelled as <em>Confirmed public signal</em>, <em>Possible integration</em>, or <em>No public evidence found</em>.</p>
      </section>

      <div className="pt-2">
        <Link href="/security" className="text-sm font-medium text-[#1e5eff] dark:text-[#60a5fa] underline">
          Read Security &amp; Privacy Architecture →
        </Link>
      </div>
    </div>
  );
}
