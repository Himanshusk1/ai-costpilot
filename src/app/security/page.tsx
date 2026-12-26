import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security & Privacy",
  description: "SSRF protections, OAuth token encryption, database row-level security, and webhook verification in AI CostPilot.",
};

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#1e5eff] dark:text-[#60a5fa]">Security &amp; Trust</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Security Architecture</h1>
      </div>
      <ul className="space-y-4 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
        <li><strong className="text-foreground">SSRF Protection:</strong> Website scans resolve DNS and strictly block localhost, RFC1918 private IPs, IPv6 loopback/ULA, and cloud metadata endpoints (<code>169.254.169.254</code>). Redirects are capped at 2 validated hops and JavaScript is never executed.</li>
        <li><strong className="text-foreground">OAuth Token Encryption:</strong> Email discovery uses minimum metadata-only OAuth scopes. Tokens are encrypted at rest using AES-256-GCM and never sent to browser bundles.</li>
        <li><strong className="text-foreground">Session &amp; Password Safety:</strong> Passwords use <code>scrypt</code> with random salts and timing-safe comparison. Sessions use HMAC-SHA256 signed <code>HttpOnly</code>, <code>SameSite=Lax</code> cookies.</li>
        <li><strong className="text-foreground">Tenant Isolation &amp; RLS:</strong> Supabase PostgreSQL Row Level Security denies all direct public access to user, workspace, import, payment, alert, and lead tables.</li>
        <li><strong className="text-foreground">Verified Payment Webhooks:</strong> Paid subscriptions activate strictly after HMAC signature verification for Razorpay and Stripe webhooks.</li>
        <li><strong className="text-foreground">PII-Free Public Reports:</strong> Public <code>/report/[id]</code> pages strip email, company name, role, and spend band via an explicit allowlist serializer, and owners can revoke links anytime.</li>
      </ul>
    </div>
  );
}
