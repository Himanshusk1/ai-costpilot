import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, BellRing, Building2, FileSpreadsheet, Globe, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Features",
  description: "Explore AI CostPilot's AI Discovery, deterministic cost optimizer, CSV usage monitoring, budget alerts, and agency workspaces.",
};

const FEATURES = [
  { icon: Globe, title: "AI Usage Discovery", desc: "SSRF-protected public website scanner identifying OpenAI, Anthropic, Gemini, Azure AI, chatbot widgets, and automation tools with confidence levels." },
  { icon: BarChart3, title: "Deterministic Cost Optimizer", desc: "Decimal-safe sequential pipeline (model downgrade → prompt caching → batch → smart routing → committed capacity) with zero double-counting." },
  { icon: FileSpreadsheet, title: "CSV Usage Imports", desc: "Upload OpenAI, Anthropic, or generic billing CSV exports with validation, preview, and SHA-256 duplicate protection." },
  { icon: BellRing, title: "Budget Threshold Alerts", desc: "Configure 50%, 75%, 90%, and 100% monthly budget alerts evaluated honestly against imported CSV usage records." },
  { icon: Building2, title: "Agency Client Workspaces", desc: "Manage isolated client accounts, generate branded or white-label reports, and export clean PDFs." },
  { icon: ShieldCheck, title: "Security & Privacy First", desc: "No login needed for the calculator, strict server-side entitlement checks, AES-256-GCM OAuth token encryption, and PII-free public reports." },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-10">
      <div className="max-w-2xl">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">Platform Capabilities</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Built for teams managing real AI spend.</h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          Every feature is designed to replace guesswork with auditable pricing, honest evidence indicators, and reproducible savings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <Card key={f.title}>
              <CardHeader>
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#1e5eff]/10 text-[#1e5eff] dark:text-[#60a5fa]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <CardTitle>{f.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{f.desc}</CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="accent" size="lg">
          <Link href="/discovery">Discover Your AI Footprint <ArrowRight className="h-4 w-4" /></Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/calculator">Calculate AI Costs — Free</Link>
        </Button>
      </div>
    </div>
  );
}
