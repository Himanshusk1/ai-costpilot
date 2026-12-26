# AI Discovery Engine — Aivanta

Source: [`src/lib/discovery-scanner.ts`](./src/lib/discovery-scanner.ts), [`src/lib/ssrf-guard.ts`](./src/lib/ssrf-guard.ts), and [`src/app/api/discovery/scan/route.ts`](./src/app/api/discovery/scan/route.ts).

## Three Discovery Channels

1. **Website Intelligence Scanner** (Live): Inspects publicly served HTML and up to 3 public `<script src="...">` bundles for API hosts, SDK references, and AI chatbot widgets without executing JavaScript.
2. **Authorized Email Intelligence** (Adapter Ready): Extensible Gmail & Microsoft Outlook metadata-only OAuth configuration showing required scopes, encryption details, and setup state when credentials are not configured.
3. **Connected Providers & CSV Imports**: Extensible OpenAI / Anthropic / Gemini / Azure OpenAI usage adapter registry paired with live CSV import and manual workload calculator flows.

## Honest Evidence Levels

- `confirmed_public_signal` (high confidence): Direct public API host, widget script URL, or SDK reference found in markup/assets.
- `possible_integration` (medium confidence): Keyword/model reference found publicly — **never proves active API spend**.
- `no_public_evidence`: No matching public signals found (backend server-side AI calls are invisible externally).

Website scans **never** claim exact monthly spend, request counts, or token totals.
