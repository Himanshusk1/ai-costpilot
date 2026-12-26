import OpenAI from "openai";
import { MODEL_CATALOGUE } from "./model-catalogue";
import {
  aiIntakeOutputSchema,
  type AIIntakeOutput,
} from "./schemas";
import {
  canAffordAiRequest,
  estimateIntakeCallCostUsd,
  recordAiSpend,
} from "./spend-cap";

const DEFAULT_INTAKE_MODEL = "gpt-4.1-mini";
const AI_TIMEOUT_MS = 15_000;

export const ALLOWED_MODEL_IDS = MODEL_CATALOGUE.map((m) => m.id);

export const AI_INTAKE_SYSTEM_PROMPT = `You are a structured workload extraction assistant for Meterline's LLM Cost Optimizer.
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
6. Catalogue model IDs by provider:
${MODEL_CATALOGUE.map((m) => `   - provider="${m.provider}", modelId="${m.id}" (${m.displayName})`).join("\n")}

Return ONLY valid JSON matching the schema.`;

export const AI_INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["workloads", "summaryNote"],
  properties: {
    workloads: {
      type: "array",
      minItems: 1,
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "name",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixPct",
          "batchEligiblePct",
          "smartRoutingPct",
          "inferredFields",
        ],
        properties: {
          name: { type: "string" },
          provider: {
            type: "string",
            enum: ["openai", "anthropic", "google", "mistral", "deepseek", "open_weight"],
          },
          modelId: { type: "string", enum: ALLOWED_MODEL_IDS },
          requestsPerMonth: { type: "number" },
          avgInputTokens: { type: "number" },
          avgOutputTokens: { type: "number" },
          taskType: {
            type: "string",
            enum: [
              "chat",
              "classification",
              "summarisation",
              "code_generation",
              "rag",
              "agentic",
            ],
          },
          qualityRequirement: {
            type: "string",
            enum: ["must_stay_frontier", "good_enough", "cheapest_that_works"],
          },
          repeatedPrefixPct: { type: "number" },
          batchEligiblePct: { type: "number" },
          smartRoutingPct: { type: "number" },
          inferredFields: { type: "array", items: { type: "string" } },
        },
      },
    },
    summaryNote: { type: "string" },
  },
} as const;

export function validateAiIntakePayload(raw: unknown): {
  success: true;
  data: AIIntakeOutput;
} | {
  success: false;
  error: string;
} {
  const parsed = aiIntakeOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: `AI output failed schema validation: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
    };
  }

  // Ensure every extracted modelId actually exists in our verified catalogue
  const validModelMap = new Map(MODEL_CATALOGUE.map((m) => [m.id, m.provider]));
  const normalizedWorkloads = parsed.data.workloads.map((w) => {
    const matchedProvider = validModelMap.get(w.modelId);
    if (!matchedProvider) {
      return {
        ...w,
        provider: "openai" as const,
        modelId: "gpt-4o",
        inferredFields: Array.from(new Set([...w.inferredFields, "modelId", "provider"])),
      };
    }
    if (matchedProvider !== w.provider) {
      return {
        ...w,
        provider: matchedProvider,
      };
    }
    return w;
  });

  return {
    success: true,
    data: {
      workloads: normalizedWorkloads,
      summaryNote: parsed.data.summaryNote,
    },
  };
}

export async function extractWorkloadsFromText(description: string): Promise<
  | { ok: true; data: AIIntakeOutput; modelUsed: string }
  | { ok: false; code: "DISABLED" | "CAP_REACHED" | "TIMEOUT" | "INVALID_OUTPUT" | "UPSTREAM_ERROR"; message: string }
> {
  if (process.env.AI_INTAKE_ENABLED === "false" || !process.env.OPENAI_API_KEY) {
    return {
      ok: false,
      code: "DISABLED",
      message:
        "AI plain-English intake is currently disabled (no OpenAI API key configured on the server). You can enter your workloads manually in the calculator.",
    };
  }

  const capCheck = canAffordAiRequest(0.02);
  if (!capCheck.allowed) {
    return {
      ok: false,
      code: "CAP_REACHED",
      message: `Daily AI intake spending cap ($${capCheck.capUsd.toFixed(2)}) has been reached for today. Please use the manual calculator instead.`,
    };
  }

  const model = process.env.OPENAI_INTAKE_MODEL || DEFAULT_INTAKE_MODEL;
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: AI_TIMEOUT_MS,
    maxRetries: 1,
  });

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0,
      max_tokens: 1500,
      messages: [
        { role: "system", content: AI_INTAKE_SYSTEM_PROMPT },
        { role: "user", content: description },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "workload_extraction",
          strict: true,
          schema: AI_INTAKE_JSON_SCHEMA as unknown as Record<string, unknown>,
        },
      },
    });

    const inputTokens = completion.usage?.prompt_tokens ?? 800;
    const outputTokens = completion.usage?.completion_tokens ?? 400;
    recordAiSpend(estimateIntakeCallCostUsd(inputTokens, outputTokens, model));

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return {
        ok: false,
        code: "INVALID_OUTPUT",
        message: "The AI service returned an empty response. Please try again or enter workloads manually.",
      };
    }

    let json: unknown;
    try {
      json = JSON.parse(content);
    } catch {
      return {
        ok: false,
        code: "INVALID_OUTPUT",
        message: "The AI service returned invalid JSON. Please switch to manual entry or retry.",
      };
    }

    const validated = validateAiIntakePayload(json);
    if (!validated.success) {
      return {
        ok: false,
        code: "INVALID_OUTPUT",
        message: "The AI output did not match our strict workload schema. Please use manual entry.",
      };
    }

    return { ok: true, data: validated.data, modelUsed: model };
  } catch (err: unknown) {
    const error = err as { name?: string; message?: string };
    if (error?.name === "APIConnectionTimeoutError" || error?.name === "AbortError") {
      return {
        ok: false,
        code: "TIMEOUT",
        message: "The AI intake request timed out after 15 seconds. You can retry or enter your workloads manually.",
      };
    }
    console.error("[ai-intake] upstream error:", error?.message ?? "unknown");
    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      message: "Unable to reach the AI intake service right now. Please continue with manual entry.",
    };
  }
}
