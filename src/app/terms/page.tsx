import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing use of the AI CostPilot web application.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
      <p className="text-sm text-muted-foreground">Effective date: December 23, 2026</p>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">1. Informational estimates only</h2>
        <p>
          AI CostPilot provides deterministic cost estimates derived from
          publicly documented provider list prices. Actual bills vary based on token counts,
          cache hit rates, reasoning tokens, regional surcharges, taxes, and negotiated
          enterprise agreements.
        </p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">2. Acceptable use</h2>
        <p>
          Do not abuse the AI intake, report saving, or price-alert endpoints with automated
          spam or excessive traffic. Rate limits and daily spending caps are enforced to keep
          the service reliable.
        </p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">3. No warranty</h2>
        <p>
          This application is provided &ldquo;as is&rdquo; without warranties of any kind.
          Always verify pricing directly on each provider&apos;s official pricing page before
          making purchasing or architectural commitments.
        </p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">4. Assignment disclaimer</h2>
        <p>
          AI CostPilot (formerly referred to as Meterline in early assignment documentation) is an educational and portfolio project built as an AI API cost optimization platform.
        </p>
      </section>
    </div>
  );
}
