import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact & Support",
  description: "Reach the AI CostPilot team for onboarding, agency white-label reports, or security disclosures.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 space-y-5">
      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">Contact</span>
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">Get in touch</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Questions about Agency white-label reports, custom CSV importers, or security disclosures? Replace the placeholder support address below with your active domain inbox before launch.
      </p>
      <div className="rounded-lg border border-border bg-card p-5 text-sm space-y-2">
        <div><strong>Support email:</strong> <code>support@your-ai-costpilot-domain.com</code></div>
        <div><strong>Security reports:</strong> <code>security@your-ai-costpilot-domain.com</code></div>
      </div>
      <Button asChild variant="accent">
        <Link href="/calculator">Try the free calculator</Link>
      </Button>
    </div>
  );
}
