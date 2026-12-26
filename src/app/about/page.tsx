import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About AI CostPilot",
  description: "AI CostPilot is an AI API cost optimization platform built to help businesses discover, understand, and optimize AI spending.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-5">
      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">About</span>
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">Clarity for modern AI infrastructure spend.</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Teams adopt LLMs quickly across support bots, internal copilots, code review, and automation workflows — often without a single place showing what is running or what it costs. AI CostPilot replaces inflated calculators and guesswork with transparent discovery, verified official pricing, and sequential optimization math.
      </p>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Tagline: <strong className="text-foreground">AI Cost Intelligence. Smarter AI Spending.</strong>
      </p>
    </div>
  );
}
