import Link from "next/link";
import { PRICING_VERIFIED_DATE } from "@/lib/model-catalogue";
import { AivantaWordmark } from "./aivanta-logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <Link href="/">
              <AivantaWordmark />
            </Link>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
              AI Cost Intelligence. Smarter AI Spending. Discover your AI footprint, track
              provider bills, and optimize every model with verifiable pricing (verified{" "}
              {PRICING_VERIFIED_DATE}).
            </p>
          </div>

          <div className="sm:col-span-2">
            <h4 className="text-xs font-semibold text-foreground">Platform</h4>
            <ul className="mt-3 space-y-2 text-[13px] text-muted-foreground">
              <li><Link href="/discovery" className="hover:text-foreground">AI Discovery</Link></li>
              <li><Link href="/calculator" className="hover:text-foreground">Cost Optimizer</Link></li>
              <li><Link href="/intake" className="hover:text-foreground">AI Intake</Link></li>
              <li><Link href="/pricing" className="hover:text-foreground">Pricing</Link></li>
              <li><Link href="/dashboard" className="hover:text-foreground">Dashboard</Link></li>
            </ul>
          </div>

          <div className="sm:col-span-3">
            <h4 className="text-xs font-semibold text-foreground">Solutions</h4>
            <ul className="mt-3 space-y-2 text-[13px] text-muted-foreground">
              <li><Link href="/optimize/openai" className="hover:text-foreground">OpenAI Optimization</Link></li>
              <li><Link href="/optimize/claude" className="hover:text-foreground">Claude Optimization</Link></li>
              <li><Link href="/optimize/gemini" className="hover:text-foreground">Gemini Optimization</Link></li>
              <li><Link href="/optimize/agency" className="hover:text-foreground">Agency Cost Reports</Link></li>
              <li><Link href="/use-cases" className="hover:text-foreground">Use Cases</Link></li>
            </ul>
          </div>

          <div className="sm:col-span-3">
            <h4 className="text-xs font-semibold text-foreground">Company &amp; Trust</h4>
            <ul className="mt-3 space-y-2 text-[13px] text-muted-foreground">
              <li><Link href="/docs" className="hover:text-foreground">Documentation</Link></li>
              <li><Link href="/security" className="hover:text-foreground">Security &amp; Privacy</Link></li>
              <li><Link href="/about" className="hover:text-foreground">About</Link></li>
              <li><Link href="/contact" className="hover:text-foreground">Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} AI CostPilot. AI API Cost Optimization Platform.</p>
          <p>Zero login for calculator · SSRF-protected discovery · PII-free share links</p>
        </div>
      </div>
    </footer>
  );
}
