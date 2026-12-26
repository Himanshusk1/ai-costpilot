import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Use Cases",
  description: "How AI agencies, SaaS startups, software consultancies, and freelance AI developers use AI CostPilot.",
};

const CASES = [
  { title: "AI Automation Agencies", desc: "Audit client websites for shadow AI tools, track separate client workspaces, and export clean PDF cost reports without exposing internal margins.", href: "/optimize/agency" },
  { title: "AI SaaS Startups", desc: "Stop overpaying on default flagship models for chat, classification, and RAG workloads while maintaining quality tiers.", href: "/calculator" },
  { title: "Engineering & FinOps Teams", desc: "Import monthly billing CSVs to separate actual spend from modelled savings and set 50/75/90/100% budget alerts.", href: "/dashboard/imports" },
  { title: "Freelance AI Developers", desc: "Scope realistic monthly LLM budgets for client proposals in 60 seconds with shareable PII-free links.", href: "/intake" },
];

export default function UseCasesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-10">
      <div className="max-w-2xl">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">Use Cases</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Who uses AI CostPilot.</h1>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {CASES.map((c) => (
          <Card key={c.title} className="hover:border-[#1e5eff]/40 transition-colors">
            <CardHeader>
              <CardTitle>{c.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>{c.desc}</p>
              <Link href={c.href} className="text-xs font-medium text-[#1e5eff] dark:text-[#60a5fa] underline">
                Explore workflow →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
