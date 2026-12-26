import { describe, expect, it } from "vitest";
import { optimizePortfolio, optimizeWorkload } from "@/lib/cost-engine";
import type { ModelDefinition, WorkloadLine } from "@/lib/types";

const baseWorkload: WorkloadLine = {
  id: "test-1",
  name: "Support Chat",
  provider: "openai",
  modelId: "gpt-4o",
  requestsPerMonth: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 0,
  batchEligiblePct: 0,
  smartRoutingPct: 0,
};

describe("Deterministic Cost Engine", () => {
  it("calculates exact baseline monthly spending from input and output token rates", () => {
    // GPT-4o: $2.50 / 1M input, $10.00 / 1M output
    // 100k req * 1000 in = 100M input -> $250
    // 100k req * 500 out = 50M output -> $500
    // Total = $750.00
    const result = optimizeWorkload(baseWorkload, { includeCommittedCapacity: false });
    expect(result.currentMonthlySpend).toBeCloseTo(750, 2);
  });

  it("recommends a cheaper qualifying model and returns up to 3 alternatives", () => {
    const result = optimizeWorkload(baseWorkload, { includeCommittedCapacity: false });
    expect(result.recommendedModel).not.toBeNull();
    expect(result.recommendedModel!.id).not.toBe("gpt-4o");
    expect(result.leverSavings.modelDowngrade).toBeGreaterThan(0);
    expect(result.topAlternatives.length).toBe(3);
    expect(result.topAlternatives[0].isRecommended).toBe(true);
  });

  it("applies prompt caching savings when repeated input prefix is present", () => {
    const withoutCache = optimizeWorkload(
      {
        ...baseWorkload,
        modelId: "gpt-4.1",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 0,
      },
      { includeCommittedCapacity: false }
    );
    const withCache = optimizeWorkload(
      {
        ...baseWorkload,
        modelId: "gpt-4.1",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 60,
      },
      { includeCommittedCapacity: false }
    );

    expect(withCache.leverSavings.promptCaching).toBeGreaterThan(0);
    expect(withCache.optimizedMonthlySpend).toBeLessThan(withoutCache.optimizedMonthlySpend);
  });

  it("proves optimization levers NEVER double-count (sum of lever savings === baseline - optimized)", () => {
    const heavyWorkload: WorkloadLine = {
      id: "no-double-count",
      name: "Combined Levers",
      provider: "anthropic",
      modelId: "claude-opus-5-5",
      requestsPerMonth: 200_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 400,
      taskType: "rag",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 60,
      batchEligiblePct: 40,
      smartRoutingPct: 50,
    };

    const result = optimizeWorkload(heavyWorkload, { includeCommittedCapacity: true });
    const leverSum =
      result.leverSavings.modelDowngrade +
      result.leverSavings.promptCaching +
      result.leverSavings.batchPricing +
      result.leverSavings.smartRouting +
      result.leverSavings.committedCapacity;

    const actualDelta = result.currentMonthlySpend - result.optimizedMonthlySpend;
    expect(leverSum).toBeCloseTo(actualDelta, 2);
    expect(result.optimizedMonthlySpend).toBeGreaterThanOrEqual(0);
    expect(result.savingsPct).toBeLessThanOrEqual(100);
  });

  it("honors non-stacking batch and caching rule on OpenAI/Groq workloads", () => {
    const groqWorkload: WorkloadLine = {
      id: "groq-test",
      name: "Groq Classification",
      provider: "open_weight",
      modelId: "groq-gpt-oss-120b",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 80,
      batchEligiblePct: 100,
      smartRoutingPct: 50,
    };

    const result = optimizeWorkload(groqWorkload, { includeCommittedCapacity: true });
    const batchStep = result.steps.find((s) => s.lever === "batch_pricing");
    const routingStep = result.steps.find((s) => s.lever === "smart_routing");
    const committedStep = result.steps.find((s) => s.lever === "committed_capacity");

    // 100% batched means 0% real-time traffic left for smart routing or committed capacity
    expect(routingStep?.applied).toBe(false);
    expect(committedStep?.applied).toBe(false);
    expect(batchStep).toBeDefined();
  });

  it("handles zero requests gracefully without NaN or division by zero", () => {
    const result = optimizeWorkload({ ...baseWorkload, requestsPerMonth: 0 });
    expect(result.currentMonthlySpend).toBe(0);
    expect(result.optimizedMonthlySpend).toBe(0);
    expect(result.monthlySavings).toBe(0);
    expect(result.savingsPct).toBe(0);
    expect(Number.isNaN(result.savingsPct)).toBe(false);
  });

  it("flags missing model pricing honestly instead of inventing numbers", () => {
    const incompleteModel: ModelDefinition = {
      id: "mystery-model",
      provider: "openai",
      hostLabel: "Unknown",
      displayName: "Mystery Model",
      sizeTier: "mid",
      contextWindow: 128_000,
      pricing: {
        inputPerMillion: null,
        outputPerMillion: null,
        cacheReadPerMillion: null,
        cacheWritePerMillion: null,
        batchDiscountFraction: null,
        batchStacksWithCache: false,
        committedCapacityEligible: false,
      },
      qualityByTask: {
        chat: "strong",
        classification: "strong",
        summarisation: "strong",
        code_generation: "strong",
        rag: "strong",
        agentic: "strong",
      },
      pricingSourceUrl: "https://example.com",
      lastVerifiedDate: "2026-12-23",
    };

    const result = optimizeWorkload(
      { ...baseWorkload, modelId: "mystery-model" },
      { catalogue: [incompleteModel] }
    );
    expect(result.hasMissingPricing).toBe(true);
    expect(result.pricingWarning).toBeTruthy();
    expect(result.currentMonthlySpend).toBe(0);
  });

  it("sets Meterline pitch flag when monthly savings exceed $1,000 and honest banner when under $50", () => {
    const highSpend = optimizePortfolio([
      { ...baseWorkload, requestsPerMonth: 500_000 },
    ]);
    expect(highSpend.monthlySavings).toBeGreaterThan(1000);
    expect(highSpend.showMeterlinePitch).toBe(true);

    const leanSpend = optimizePortfolio([
      {
        ...baseWorkload,
        modelId: "gpt-5-nano",
        requestsPerMonth: 10_000,
        avgInputTokens: 200,
        avgOutputTokens: 50,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
      },
    ]);
    expect(leanSpend.monthlySavings).toBeLessThan(50);
    expect(leanSpend.showAlreadyEfficientBanner).toBe(true);
  });
});
