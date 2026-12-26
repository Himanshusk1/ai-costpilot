import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Meterline LLM Cost Optimizer handles workload data, emails, and public reports.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">Effective date: December 23, 2026</p>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">1. What we collect</h2>
        <p>
          You can use the workload calculator and results dashboard without creating an account
          or sharing personal information. Workload inputs are stored locally in your
          browser&apos;s <code>localStorage</code>.
        </p>
        <p>
          When you explicitly save a report or subscribe to price-drop notifications, we store
          your email address and optional fields (company name, job role, monthly spend band)
          in Supabase PostgreSQL behind Row Level Security.
        </p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">2. Public shareable reports</h2>
        <p>
          Shareable links at <code>/report/[id]</code> contain only workload volumes, model
          selections, and cost calculations. Email addresses, company names, job roles, and
          spend bands are explicitly stripped before public serialization.
        </p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">3. AI plain-English intake</h2>
        <p>
          If you choose to use the optional AI intake page, the text you enter is sent to the
          OpenAI API strictly to extract structured workload JSON. Do not paste API keys,
          customer PII, or confidential production prompts into the intake form.
        </p>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground leading-relaxed">
        <h2 className="text-lg font-semibold text-foreground">4. Email delivery &amp; retention</h2>
        <p>
          Transactional emails (saved report links and alert confirmations) are sent via
          Resend. You may request deletion of your saved lead data or unsubscribe from alerts
          at any time by contacting the site operator.
        </p>
      </section>
    </div>
  );
}
