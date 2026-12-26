# Landing Page Copy — Meterline LLM Cost Optimizer

## Hero

- **Badge**: `Updated with official pricing · 2026-12-23`
- **Headline**: `Stop overpaying for LLM tokens without guessing.`
- **Subheadline**: `Enter your real AI workloads across six provider categories. Meterline runs a deterministic, non-double-counted cost engine to show exactly how much you can save through model right-sizing, prompt caching, batching, and smart routing.`
- **Primary CTA**: `Calculate Your AI Savings` → `/calculator`
- **Secondary CTA**: `Describe in Plain English` → `/intake`

## Mock Social Proof (Clearly Labelled Placeholder)

> *Note: Shown in the UI with a visible "Illustrative only" badge until replaced with real customer quotes from `CUSTOMER_CONVERSATIONS.md`.*

- Quote 1: *"Placeholder quote for Product Hunt launch — swap with a real customer testimonial after conducting interviews documented in CUSTOMER_CONVERSATIONS.md."* — `[Real Name], [Role] at [Company]`
- Quote 2: *"Placeholder quote highlighting how non-double-counted breakdowns helped justify switching classification workloads to a smaller tier."* — `[Real Name], [Role] at [Company]`

## Five FAQs

1. **Does Meterline use an LLM to calculate my costs?**
   No. All pricing math runs in a deterministic, decimal-safe TypeScript engine using official provider list prices. OpenAI is only used optionally on the plain-English intake page to parse text into editable workload fields.
2. **How do you prevent double-counting savings?**
   Optimizations run in a strict sequential pipeline: model downgrade → prompt caching → batch pricing → smart routing → committed capacity (20%). Each step operates strictly on the remaining spend, and incompatible discounts (like non-stackable batch + cache on OpenAI, Gemini, or Groq) are never combined.
3. **Do I need to create an account or connect API keys?**
   No login and no API keys required. Your workload inputs persist locally in your browser. Email is only requested if you choose to save a shareable report link or subscribe to price-drop alerts.
4. **Are my email and company name visible on public shareable links?**
   Never. Every public `/report/[id]` page passes through an explicit allowlist serializer that strips email addresses, company names, job roles, and spend bands before rendering.
5. **Where do your model prices come from?**
   Every model in our centralized catalogue links directly to its official provider pricing documentation (verified `2026-12-23`). Missing prices are flagged honestly rather than guessed.
