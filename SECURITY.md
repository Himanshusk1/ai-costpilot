# Security Architecture — Aivanta

## Threat Controls

1. **SSRF Prevention (`src/lib/ssrf-guard.ts`)**
   - Allows only `http://` and `https://` URLs with no embedded credentials.
   - Blocks `localhost`, `.local`, `.internal`, `metadata.google.internal`.
   - Resolves DNS before fetching and rejects RFC1918 private ranges (`10/8`, `172.16/12`, `192.168/16`), loopback (`127/8`, `::1`), link-local / cloud metadata (`169.254/16`, `fe80::/10`), and IPv6-mapped IPv4 bypasses (`::ffff:127.0.0.1`).
   - Manual redirect handling capped at 2 validated hops; each redirect hop re-runs `validateSafePublicUrl()`.
   - Timeouts (8s), response byte cap (1.5 MB), max 3 public scripts inspected, **zero JavaScript execution**.

2. **OAuth Token Protection (`src/lib/oauth-adapters.ts`)**
   - Minimum metadata-only scopes (`gmail.metadata`, `Mail.ReadBasic`).
   - Never asks for email passwords.
   - AES-256-GCM encryption helper for server-side token storage.

3. **Authentication & Tenant Isolation (`src/lib/auth.ts`, `supabase/migrations/0002_saas.sql`)**
   - `scrypt` password hashing with random 16-byte salts and timing-safe comparison.
   - HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies (`Secure` over HTTPS).
   - Server-side redirects protecting `/dashboard/*` and `/admin/*`.
   - Deny-all RLS policies for anon/authenticated on all private tenant tables.
   - Explicit allowlist serializer stripping PII from public `/report/[id]` links.

4. **Billing & AI Safeguards**
   - Razorpay and Stripe webhooks verified with HMAC-SHA256 before updating plan state.
   - OpenAI intake protected by 2,000-char limit, IP rate limit, 15s timeout, Zod validation, and `$5/day` hard spend cap.
