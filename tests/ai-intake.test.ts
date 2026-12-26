import { describe, expect, it } from "vitest";
import { extractWorkloadsFromText, validateAiIntakePayload } from "@/lib/ai-intake";

describe("AI Intake Validation", () => {
  it("accepts a valid structured workload extraction payload", () => {
    const payload = {
      workloads: [
        {
          name: "Customer Support Chatbot",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40_000,
          avgInputTokens: 1_200,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 30,
          batchEligiblePct: 0,
          smartRoutingPct: 30,
          inferredFields: ["avgInputTokens", "avgOutputTokens"],
        },
      ],
      summaryNote: "Extracted one chat workload from description.",
    };

    const validated = validateAiIntakePayload(payload);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.data.workloads[0].modelId).toBe("gpt-4o");
      expect(validated.data.workloads[0].inferredFields).toContain("avgInputTokens");
    }
  });

  it("rejects malformed AI output (negative requests, invalid task type)", () => {
    const badPayload = {
      workloads: [
        {
          name: "Broken Workload",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: -500,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "invalid_task",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 120,
          batchEligiblePct: 0,
          smartRoutingPct: 0,
          inferredFields: [],
        },
      ],
      summaryNote: "Bad",
    };

    const validated = validateAiIntakePayload(badPayload);
    expect(validated.success).toBe(false);
  });

  it("normalizes unknown modelId safely and marks it inferred", () => {
    const payload = {
      workloads: [
        {
          name: "Mystery Model Workload",
          provider: "openai",
          modelId: "gpt-99-imaginary",
          requestsPerMonth: 10_000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 0,
          batchEligiblePct: 0,
          smartRoutingPct: 0,
          inferredFields: [],
        },
      ],
      summaryNote: "Fallback test",
    };

    const validated = validateAiIntakePayload(payload);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.data.workloads[0].modelId).toBe("gpt-4o");
      expect(validated.data.workloads[0].inferredFields).toContain("modelId");
    }
  });

  it("returns graceful DISABLED result when OPENAI_API_KEY is missing", async () => {
    const prevKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    try {
      const outcome = await extractWorkloadsFromText("We run 40,000 support chats monthly.");
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) {
        expect(outcome.code).toBe("DISABLED");
      }
    } finally {
      if (prevKey) process.env.OPENAI_API_KEY = prevKey;
    }
  });
});
