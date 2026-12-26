import type { Metadata } from "next";
import { DiscoveryConsole } from "@/components/discovery-console";

export const metadata: Metadata = {
  title: "AI Usage Discovery & Footprint Scanner",
  description:
    "Discover public AI providers, chatbot widgets, and integration signals across your company website with SSRF-protected scanning.",
};

export default function DiscoveryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div className="border-b border-border pb-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">
          AI Discovery
        </span>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Discover your company&apos;s AI footprint.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Combine public website signal scanning, metadata-only OAuth billing discovery, and
          CSV usage imports to get a clear, honest inventory of every AI service your team
          uses.
        </p>
      </div>

      <DiscoveryConsole />
    </div>
  );
}
