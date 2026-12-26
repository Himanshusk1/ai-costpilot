# AI Intake Prompts & Schemas

Source of truth: [`src/lib/ai-intake.ts`](./src/lib/ai-intake.ts) and [`src/lib/schemas.ts`](./src/lib/schemas.ts).

## Design Decisions

1. **Extraction only — never math**: The prompt explicitly forbids calculating prices, monthly totals, or savings. All financial math happens in `src/lib/cost-engine.ts`.
2. **Strict JSON Schema output**: Uses OpenAI `response_format: { type: "json_schema", strict: true }` with `modelId` constrained to an `enum` of verified catalogue IDs.
3. **Explicit `inferredFields` auditability**: Any value omitted by the user and estimated by the model (e.g., token counts or cache %) must be listed in `inferredFields` so `/review` can highlight it for human verification.
4. **Deterministic settings**: `temperature: 0`, `max_tokens: 1500`, 15-second timeout, 2,000-character user input cap, 10 requests/hour/IP rate limit, and `$5.00/day` hard spend cap.
5. **Defense in depth**: After OpenAI responds, the server parses JSON inside `try/catch`, validates with `aiIntakeOutputSchema` (Zod), verifies every `modelId` exists in `MODEL_CATALOGUE`, and normalizes mismatches safely.

## System Prompt

```text
You are a structured workload extraction assistant for Meterline's LLM Cost Optimizer.
Your ONLY job is to convert a user's plain-English description of their AI/LLM usage into a strict JSON object matching the required schema.

Rules:
1. NEVER calculate costs, dollar savings, or prices. Only extract workload volumes and parameters.
2. Map each distinct use case (e.g. customer support chatbot, ticket classification, RAG assistant) to its own item in "workloads".
3. Use ONLY model IDs from the provided catalogue list. If the user says "GPT" without a version, choose "gpt-4o" and include "modelId" in "inferredFields". If they say "Claude" without a version, choose "claude-sonnet-5-5" and include "modelId" in "inferredFields".
4. Whenever you estimate a missing number (such as avgInputTokens, avgOutputTokens, repeatedPrefixPct, batchEligiblePct, smartRoutingPct, qualityRequirement, or modelId), list that exact field name in "inferredFields".
5. Reasonable defaults when omitted:
   - chat: avgInputTokens=1200, avgOutputTokens=300, repeatedPrefixPct=30, batchEligiblePct=0, smartRoutingPct=30, qualityRequirement="good_enough"
   - classification: avgInputTokens=500, avgOutputTokens=80, repeatedPrefixPct=20, batchEligiblePct=80 if nightly/async else 20, smartRoutingPct=0, qualityRequirement="cheapest_that_works"
   - summarisation: avgInputTokens=2000, avgOutputTokens=250, repeatedPrefixPct=15, batchEligiblePct=40, smartRoutingPct=20, qualityRequirement="good_enough"
   - code_generation: avgInputTokens=3000, avgOutputTokens=600, repeatedPrefixPct=40, batchEligiblePct=0, smartRoutingPct=20, qualityRequirement="must_stay_frontier"
   - rag: avgInputTokens=3000, avgOutputTokens=350, repeatedPrefixPct=45, batchEligiblePct=0, smartRoutingPct=25, qualityRequirement="good_enough"
   - agentic: avgInputTokens=2500, avgOutputTokens=450, repeatedPrefixPct=50, batchEligiblePct=0, smartRoutingPct=20, qualityRequirement="good_enough"
6. Catalogue model IDs by provider: [dynamically injected from MODEL_CATALOGUE]

Return ONLY valid JSON matching the schema.
```

## Output JSON Schema (Summary)

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["workloads", "summaryNote"],
  "properties": {
    "workloads": {
      "type": "array",
      "minItems": 1,
      "maxItems": 10,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "name", "provider", "modelId", "requestsPerMonth",
          "avgInputTokens", "avgOutputTokens", "taskType",
          "qualityRequirement", "repeatedPrefixPct",
          "batchEligiblePct", "smartRoutingPct", "inferredFields"
        ]
      }
    },
    "summaryNote": { "type": "string" }
  }
}
```
