import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const GUIDES: Record<string, { title: string; subtitle: string; points: string[] }> = {
  openai: {
    title: "OpenAI Cost Optimization",
    subtitle: "Compare GPT-4o, GPT-4.1, GPT-5 mini, and nano tiers with prompt caching and 50% Batch API rules.",
    points: [
      "Audit legacy GPT-4o workloads against GPT-4.1 or GPT-5 mini when quality requirements allow.",
      "Apply prompt caching for repeated system instructions and tool definitions.",
      "Move nightly classification and extraction jobs to the 50% off Batch API (without double-counting against caching).",
    ],
  },
  claude: {
    title: "Claude (Anthropic) Cost Optimization",
    subtitle: "Right-size across Opus, Sonnet, and Haiku with stackable prompt caching and Batch API math.",
    points: [
      "Anthropic's Batch API stacks directly with prompt caching for high-volume async workflows.",
      "Account honestly for 5-minute TTL cache-write premiums (1.25× base input).",
      "Route high-volume extraction and triage traffic from Sonnet down to Haiku.",
    ],
  },
  gemini: {
    title: "Google Gemini Cost Optimization",
    subtitle: "Compare Gemini 2.5 Pro, Flash, and Flash-Lite with context caching and deferred batch discounts.",
    points: [
      "Use Gemini 2.5 Flash or Flash-Lite for high-throughput RAG and summarization.",
      "Remember Pro output pricing includes thinking tokens.",
      "Import GCP Cloud Billing CSV exports to track actual Gemini costs.",
    ],
  },
  agency: {
    title: "AI Agency Cost Reports",
    subtitle: "Deliver credible, white-label AI cost audits across multiple client workspaces.",
    points: [
      "Run authorized website scans to surface public AI widgets and SDK signals.",
      "Isolate client usage imports inside dedicated Agency workspaces.",
      "Export clean PDF and PII-free shareable audit links with revocation controls.",
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(GUIDES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = GUIDES[slug];
  if (!guide) return { title: "Optimization Guide" };
  return { title: guide.title, description: guide.subtitle };
}

export default async function OptimizeGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = GUIDES[slug];
  if (!guide) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-6">
      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">
        AI CostPilot Optimization Guide
      </span>
      <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{guide.title}</h1>
      <p className="text-base text-muted-foreground leading-relaxed">{guide.subtitle}</p>
      <ul className="list-disc space-y-2.5 pl-5 text-sm text-foreground/90">
        {guide.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3 pt-4">
        <Button asChild variant="accent" size="lg">
          <Link href="/calculator">
            Calculate Savings — Free <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/discovery">Discover AI Footprint</Link>
        </Button>
      </div>
    </div>
  );
}
