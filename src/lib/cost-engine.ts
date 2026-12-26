import Decimal from "decimal.js";
import {
  MODEL_CATALOGUE,
  PRICING_VERIFIED_DATE,
  QUALITY_TIER_RANK,
  getModelById,
  meetsQualityRequirement,
} from "./model-catalogue";
import type {
  ModelAlternative,
  ModelDefinition,
  OptimizationStepBreakdown,
  PortfolioOptimizationResult,
  TaskType,
  WorkloadCostResult,
  WorkloadLine,
} from "./types";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

const ONE_MILLION = new Decimal(1_000_000);
const COMMITTED_CAPACITY_DISCOUNT = new Decimal(0.2);

/**
 * Deterministic token cost helper (USD/month) at standard list price.
 * Returns null if the model is missing input or output pricing.
 */
export function calculateBaseMonthlySpend(
  model: ModelDefinition,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): Decimal | null {
  if (
    model.pricing.inputPerMillion === null ||
    model.pricing.outputPerMillion === null
  ) {
    return null;
  }

  const reqs = new Decimal(Math.max(0, requestsPerMonth));
  const inputTokens = reqs.mul(Math.max(0, avgInputTokens));
  const outputTokens = reqs.mul(Math.max(0, avgOutputTokens));

  const inputCost = inputTokens
    .div(ONE_MILLION)
    .mul(new Decimal(model.pricing.inputPerMillion));
  const outputCost = outputTokens
    .div(ONE_MILLION)
    .mul(new Decimal(model.pricing.outputPerMillion));

  return inputCost.plus(outputCost);
}

function getEffectiveInputCostWithCache(
  model: ModelDefinition,
  totalInputTokens: Decimal,
  repeatedPrefixFraction: Decimal
): { totalInputCost: Decimal; cacheSavings: Decimal; applied: boolean; explanation: string } {
  const baseInputRate = new Decimal(model.pricing.inputPerMillion ?? 0);
  const baseInputCost = totalInputTokens.div(ONE_MILLION).mul(baseInputRate);

  if (
    repeatedPrefixFraction.lte(0) ||
    model.pricing.cacheReadPerMillion === null
  ) {
    return {
      totalInputCost: baseInputCost,
      cacheSavings: new Decimal(0),
      applied: false,
      explanation:
        repeatedPrefixFraction.lte(0)
          ? "No repeated input prefix specified."
          : `${model.displayName} does not list prompt-caching rates in our catalogue.`,
    };
  }

  const cachedTokens = totalInputTokens.mul(repeatedPrefixFraction);
  const uncachedTokens = totalInputTokens.minus(cachedTokens);

  const cacheReadRate = new Decimal(model.pricing.cacheReadPerMillion);
  // Amortise cache write over ~20 reads per TTL window when provider charges a write premium
  const writeRate =
    model.pricing.cacheWritePerMillion !== null
      ? new Decimal(model.pricing.cacheWritePerMillion)
      : null;

  const effectiveReadCost = cachedTokens.div(ONE_MILLION).mul(cacheReadRate);
  const amortizedWriteCost = writeRate
    ? cachedTokens.div(ONE_MILLION).mul(writeRate).div(20)
    : new Decimal(0);

  const uncachedCost = uncachedTokens.div(ONE_MILLION).mul(baseInputRate);
  const newTotalInputCost = uncachedCost
    .plus(effectiveReadCost)
    .plus(amortizedWriteCost);

  const rawSavings = baseInputCost.minus(newTotalInputCost);
  if (rawSavings.lte(0)) {
    return {
      totalInputCost: baseInputCost,
      cacheSavings: new Decimal(0),
      applied: false,
      explanation: `Cache write overhead cancels out read savings on ${model.displayName}.`,
    };
  }

  return {
    totalInputCost: newTotalInputCost,
    cacheSavings: rawSavings,
    applied: true,
    explanation: writeRate
      ? `Applied ${model.displayName} cache-read pricing ($${cacheReadRate.toString()}/1M) on ${repeatedPrefixFraction.mul(100).toFixed(0)}% repeated prefix, including amortized cache-write overhead.`
      : `Applied ${model.displayName} cache-read pricing ($${cacheReadRate.toString()}/1M) on ${repeatedPrefixFraction.mul(100).toFixed(0)}% repeated input prefix.`,
  };
}

function findCheaperRoutingModel(
  primaryModel: ModelDefinition,
  taskType: TaskType,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): ModelDefinition | null {
  const primaryBase = calculateBaseMonthlySpend(
    primaryModel,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens
  );
  if (!primaryBase) return null;

  const candidates = MODEL_CATALOGUE.filter((m) => {
    if (m.id === primaryModel.id) return false;
    // Allow capable+ for routed simple traffic (basic allowed for classification)
    const minRank = taskType === "classification" ? 1 : 2;
    if (QUALITY_TIER_RANK[m.qualityByTask[taskType]] < minRank) return false;
    const cost = calculateBaseMonthlySpend(m, requestsPerMonth, avgInputTokens, avgOutputTokens);
    return cost !== null && cost.lt(primaryBase);
  }).sort((a, b) => {
    const costA = calculateBaseMonthlySpend(a, requestsPerMonth, avgInputTokens, avgOutputTokens)!;
    const costB = calculateBaseMonthlySpend(b, requestsPerMonth, avgInputTokens, avgOutputTokens)!;
    return costA.comparedTo(costB);
  });

  return candidates[0] ?? null;
}

function buildTradeOffNote(
  candidate: ModelDefinition,
  current: ModelDefinition | null,
  taskType: TaskType
): string {
  const candidateRank = QUALITY_TIER_RANK[candidate.qualityByTask[taskType]];
  const currentRank = current ? QUALITY_TIER_RANK[current.qualityByTask[taskType]] : candidateRank;

  const notes: string[] = [];
  if (candidateRank < currentRank) {
    notes.push(`Steps down from ${current?.qualityByTask[taskType]} to ${candidate.qualityByTask[taskType]} tier for ${taskType.replace("_", " ")}.`);
  } else if (candidateRank > currentRank) {
    notes.push(`Upgrades quality tier from ${current?.qualityByTask[taskType]} to ${candidate.qualityByTask[taskType]}.`);
  } else {
    notes.push(`Matches ${candidate.qualityByTask[taskType]} quality tier for ${taskType.replace("_", " ")}.`);
  }

  if (current && candidate.provider !== current.provider) {
    notes.push(`Requires migrating API integration from ${current.hostLabel} to ${candidate.hostLabel}.`);
  }

  if (current && candidate.contextWindow < current.contextWindow) {
    notes.push(`Smaller context window (${(candidate.contextWindow / 1000).toFixed(0)}K vs ${(current.contextWindow / 1000).toFixed(0)}K tokens).`);
  }

  return notes.join(" ");
}

function roundUSD(d: Decimal): number {
  return d.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toNumber();
}

export interface OptimizeOptions {
  includeCommittedCapacity?: boolean;
  catalogue?: ModelDefinition[];
}

/**
 * Optimizes a single workload line using a strictly ordered, non-double-counting pipeline:
 * 1. Baseline monthly spend (list price on current model)
 * 2. Model downgrade (cheapest suitable model meeting quality requirement)
 * 3. Prompt caching (applied to repeated input prefix on the selected model)
 * 4. Batch pricing (applied to eligible fraction respecting provider cache-stacking rules)
 * 5. Smart routing (applied ONLY to the remaining non-batched fraction of simple tasks)
 * 6. Committed capacity (flat 20% discount ONLY on eligible remaining list-price spend)
 */
export function optimizeWorkload(
  workload: WorkloadLine,
  options?: OptimizeOptions
): WorkloadCostResult {
  const includeCommittedCapacity = options?.includeCommittedCapacity ?? true;
  const catalogue = options?.catalogue ?? MODEL_CATALOGUE;

  const currentModel =
    catalogue.find((m) => m.id === workload.modelId) ??
    getModelById(workload.modelId) ??
    null;

  const zeroResult: WorkloadCostResult = {
    workloadId: workload.id,
    workloadName: workload.name,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    requestsPerMonth: workload.requestsPerMonth,
    avgInputTokens: workload.avgInputTokens,
    avgOutputTokens: workload.avgOutputTokens,
    currentModel,
    recommendedModel: currentModel,
    routingTargetModel: null,
    hasMissingPricing: false,
    currentMonthlySpend: 0,
    optimizedMonthlySpend: 0,
    monthlySavings: 0,
    annualSavings: 0,
    savingsPct: 0,
    steps: [],
    topAlternatives: [],
    leverSavings: {
      modelDowngrade: 0,
      promptCaching: 0,
      batchPricing: 0,
      smartRouting: 0,
      committedCapacity: 0,
    },
  };

  if (!currentModel) {
    return {
      ...zeroResult,
      hasMissingPricing: true,
      pricingWarning: `Model "${workload.modelId}" was not found in the verified catalogue. No pricing was invented.`,
    };
  }

  const baselineDecimal = calculateBaseMonthlySpend(
    currentModel,
    workload.requestsPerMonth,
    workload.avgInputTokens,
    workload.avgOutputTokens
  );

  if (baselineDecimal === null) {
    return {
      ...zeroResult,
      hasMissingPricing: true,
      pricingWarning: `Pricing for ${currentModel.displayName} is incomplete in the catalogue. Calculations paused to avoid inventing prices.`,
    };
  }

  if (
    workload.requestsPerMonth <= 0 ||
    (workload.avgInputTokens <= 0 && workload.avgOutputTokens <= 0)
  ) {
    return zeroResult;
  }

  const reqs = new Decimal(workload.requestsPerMonth);
  const totalInputTokens = reqs.mul(workload.avgInputTokens);
  const totalOutputTokens = reqs.mul(workload.avgOutputTokens);

  // Build ranked alternatives meeting the user's quality requirement
  const eligibleAlternatives = catalogue
    .filter(
      (m) =>
        meetsQualityRequirement(m, workload.taskType, workload.qualityRequirement) &&
        calculateBaseMonthlySpend(
          m,
          workload.requestsPerMonth,
          workload.avgInputTokens,
          workload.avgOutputTokens
        ) !== null
    )
    .map((m) => ({
      model: m,
      baseCost: calculateBaseMonthlySpend(
        m,
        workload.requestsPerMonth,
        workload.avgInputTokens,
        workload.avgOutputTokens
      )!,
    }))
    .sort((a, b) => a.baseCost.comparedTo(b.baseCost));

  // Choose recommended primary model: cheapest qualifying model (never more expensive than current)
  const cheapestEligible = eligibleAlternatives[0];
  const recommendedModel =
    cheapestEligible && cheapestEligible.baseCost.lt(baselineDecimal)
      ? cheapestEligible.model
      : currentModel;

  const recommendedBaseCost = calculateBaseMonthlySpend(
    recommendedModel,
    workload.requestsPerMonth,
    workload.avgInputTokens,
    workload.avgOutputTokens
  )!;

  const steps: OptimizationStepBreakdown[] = [];
  let runningCost = baselineDecimal;

  // ── Step 1: Model Downgrade ────────────────────────────────────────────────
  const downgradeSavings = runningCost.minus(recommendedBaseCost).gt(0)
    ? runningCost.minus(recommendedBaseCost)
    : new Decimal(0);
  const afterDowngrade = runningCost.minus(downgradeSavings);

  steps.push({
    lever: "model_downgrade",
    label: "Model downgrade",
    costBefore: roundUSD(runningCost),
    savings: roundUSD(downgradeSavings),
    costAfter: roundUSD(afterDowngrade),
    applied: downgradeSavings.gt(0),
    explanation: downgradeSavings.gt(0)
      ? `Switching from ${currentModel.displayName} to ${recommendedModel.displayName} meets the "${workload.qualityRequirement.replace(/_/g, " ")}" bar at a lower token rate.`
      : `${currentModel.displayName} is already the cheapest qualifying model for this requirement.`,
    assumptions: [
      `Quality tiers are mapped per task type (see MODEL_TIERS.md).`,
      `Assumes output length remains comparable after migration.`,
    ],
  });
  runningCost = afterDowngrade;

  // ── Step 2: Prompt Caching ─────────────────────────────────────────────────
  const repeatedPrefixFraction = new Decimal(
    Math.min(100, Math.max(0, workload.repeatedPrefixPct))
  ).div(100);

  const cacheOutcome = getEffectiveInputCostWithCache(
    recommendedModel,
    totalInputTokens,
    repeatedPrefixFraction
  );

  const outputCostAfterDowngrade = totalOutputTokens
    .div(ONE_MILLION)
    .mul(new Decimal(recommendedModel.pricing.outputPerMillion!));

  const cacheSavings = cacheOutcome.cacheSavings;
  const afterCache = runningCost.minus(cacheSavings);

  steps.push({
    lever: "prompt_caching",
    label: "Prompt caching",
    costBefore: roundUSD(runningCost),
    savings: roundUSD(cacheSavings),
    costAfter: roundUSD(afterCache),
    applied: cacheOutcome.applied,
    explanation: cacheOutcome.explanation,
    assumptions: [
      `Uses official ${recommendedModel.hostLabel} cache-read rates where published.`,
      recommendedModel.pricing.cacheWritePerMillion !== null
        ? `Cache write premium ($${recommendedModel.pricing.cacheWritePerMillion}/1M) amortized across 20 reads per TTL window.`
        : `No separate cache-write fee published for this provider.`,
    ],
  });
  runningCost = afterCache;

  // ── Step 3: Batch Pricing ──────────────────────────────────────────────────
  // Applied strictly to the batch-eligible share of the *remaining* cost.
  // If the provider does NOT allow stacking batch + cache, batch applies against
  // the uncached base rate on the eligible slice — and we only apply it if it saves more.
  const batchFraction = new Decimal(
    Math.min(100, Math.max(0, workload.batchEligiblePct))
  ).div(100);

  let batchSavings = new Decimal(0);
  let batchApplied = false;
  let batchExplanation = "No requests marked eligible for asynchronous batch processing.";

  const batchDiscount =
    recommendedModel.pricing.batchDiscountFraction !== null
      ? new Decimal(recommendedModel.pricing.batchDiscountFraction)
      : null;

  if (batchFraction.gt(0) && batchDiscount === null) {
    batchExplanation = `${recommendedModel.displayName} does not publish a batch API discount.`;
  } else if (batchFraction.gt(0) && batchDiscount !== null) {
    const batchSliceCurrentCost = runningCost.mul(batchFraction);

    if (recommendedModel.pricing.batchStacksWithCache) {
      batchSavings = batchSliceCurrentCost.mul(batchDiscount);
      batchApplied = batchSavings.gt(0);
      batchExplanation = `Applied ${batchDiscount.mul(100).toFixed(0)}% Batch API discount on ${batchFraction.mul(100).toFixed(0)}% of post-cache spend (provider allows stacking batch with prompt caching).`;
    } else {
      // Non-stacking rule: compare batch-only cost vs already-cached cost on the batch slice
      const batchSliceListCost = recommendedBaseCost.mul(batchFraction);
      const batchOnlyCost = batchSliceListCost.mul(new Decimal(1).minus(batchDiscount));
      const incrementalSavings = batchSliceCurrentCost.minus(batchOnlyCost);
      if (incrementalSavings.gt(0)) {
        batchSavings = incrementalSavings;
        batchApplied = true;
        batchExplanation = `Applied ${batchDiscount.mul(100).toFixed(0)}% Batch API discount on ${batchFraction.mul(100).toFixed(0)}% of traffic without stacking it on top of prompt caching (honouring ${recommendedModel.hostLabel} rules).`;
      } else {
        batchExplanation = `Prompt caching already beats batch pricing on this workload slice, so batch was skipped to avoid incompatible stacking.`;
      }
    }
  }

  const afterBatch = runningCost.minus(batchSavings);
  steps.push({
    lever: "batch_pricing",
    label: "Batch pricing",
    costBefore: roundUSD(runningCost),
    savings: roundUSD(batchSavings),
    costAfter: roundUSD(afterBatch),
    applied: batchApplied,
    explanation: batchExplanation,
    assumptions: [
      `Batch APIs typically carry up to a 24-hour asynchronous SLA.`,
      recommendedModel.pricing.batchStacksWithCache
        ? `${recommendedModel.hostLabel} supports stacking Batch API with prompt caching.`
        : `${recommendedModel.hostLabel} does NOT stack Batch API with prompt caching; engine takes only the better discount.`,
    ],
  });
  runningCost = afterBatch;

  // ── Step 4: Smart Routing ──────────────────────────────────────────────────
  // Applied ONLY to the remaining *non-batched* portion of traffic so we never double-count.
  const routingFractionOfTotal = new Decimal(
    Math.min(100, Math.max(0, workload.smartRoutingPct))
  ).div(100);
  const nonBatchedFraction = new Decimal(1).minus(batchFraction);
  const effectiveRoutedFraction = routingFractionOfTotal.mul(nonBatchedFraction);

  const routingTargetModel =
    effectiveRoutedFraction.gt(0)
      ? findCheaperRoutingModel(
          recommendedModel,
          workload.taskType,
          workload.requestsPerMonth,
          workload.avgInputTokens,
          workload.avgOutputTokens
        )
      : null;

  let routingSavings = new Decimal(0);
  let routingApplied = false;
  let routingExplanation = "Smart routing percentage is set to 0%.";

  if (routingFractionOfTotal.gt(0) && nonBatchedFraction.lte(0)) {
    routingExplanation = "100% of traffic is already batched, so no real-time traffic remains for smart routing.";
  } else if (routingFractionOfTotal.gt(0) && !routingTargetModel) {
    routingExplanation = `No cheaper suitable model exists to route simple traffic below ${recommendedModel.displayName}.`;
  } else if (effectiveRoutedFraction.gt(0) && routingTargetModel) {
    // Compare the *actual* remaining cost of the routed real-time slice on the primary model
    // against running that same slice on the smaller routing target model (with its own cache pricing if applicable).
    const primaryRealtimeUnitCost = cacheOutcome.totalInputCost.plus(outputCostAfterDowngrade);
    const primaryRoutedSliceCost = primaryRealtimeUnitCost.mul(effectiveRoutedFraction);

    const targetCache = getEffectiveInputCostWithCache(
      routingTargetModel,
      totalInputTokens.mul(effectiveRoutedFraction),
      repeatedPrefixFraction
    );
    const targetOutputCost = totalOutputTokens
      .mul(effectiveRoutedFraction)
      .div(ONE_MILLION)
      .mul(new Decimal(routingTargetModel.pricing.outputPerMillion!));
    const targetRoutedSliceCost = targetCache.totalInputCost.plus(targetOutputCost);

    const diff = primaryRoutedSliceCost.minus(targetRoutedSliceCost);
    if (diff.gt(0)) {
      routingSavings = diff;
      routingApplied = true;
      routingExplanation = `Routed ${routingFractionOfTotal.mul(100).toFixed(0)}% of remaining real-time traffic (${effectiveRoutedFraction.mul(100).toFixed(1)}% of total volume) to ${routingTargetModel.displayName}.`;
    } else {
      routingExplanation = `${routingTargetModel.displayName} does not reduce cost further after caching on ${recommendedModel.displayName}.`;
    }
  }

  const afterRouting = runningCost.minus(routingSavings);
  steps.push({
    lever: "smart_routing",
    label: "Smart routing",
    costBefore: roundUSD(runningCost),
    savings: roundUSD(routingSavings),
    costAfter: roundUSD(afterRouting),
    applied: routingApplied,
    explanation: routingExplanation,
    assumptions: [
      `Applied strictly to remaining non-batched traffic (${nonBatchedFraction.mul(100).toFixed(0)}% of volume) to avoid double-counting.`,
      `Assumes a lightweight classifier/router can separate simple vs. complex requests.`,
    ],
  });
  runningCost = afterRouting;

  // ── Step 5: Committed Capacity (flat 20% on eligible list-price spend) ─────
  // Never applied to batch-discounted spend (incompatible discount stacking).
  let committedSavings = new Decimal(0);
  let committedApplied = false;
  let committedExplanation = "Committed capacity discount disabled for this calculation.";

  if (includeCommittedCapacity) {
    if (!recommendedModel.pricing.committedCapacityEligible) {
      committedExplanation = `${recommendedModel.hostLabel} does not offer a standard 20% committed capacity tier in our catalogue.`;
    } else if (nonBatchedFraction.lte(0)) {
      committedExplanation = "Batch-discounted spend is excluded from committed capacity discounts.";
    } else {
      // Eligible base is the remaining non-batched share of post-routing spend
      const eligibleSpend = runningCost.mul(nonBatchedFraction);
      committedSavings = eligibleSpend.mul(COMMITTED_CAPACITY_DISCOUNT);
      committedApplied = committedSavings.gt(0);
      committedExplanation = `Assumed flat 20% committed-use discount applied to remaining non-batched list-price spend (${nonBatchedFraction.mul(100).toFixed(0)}% of volume).`;
    }
  }

  const finalCost = Decimal.max(0, runningCost.minus(committedSavings));
  steps.push({
    lever: "committed_capacity",
    label: "Committed capacity",
    costBefore: roundUSD(runningCost),
    savings: roundUSD(committedSavings),
    costAfter: roundUSD(finalCost),
    applied: committedApplied,
    explanation: committedExplanation,
    assumptions: [
      `Assumes a flat 20% reserved/committed discount negotiated directly with the provider or via AI CostPilot.`,
      `Never stacks on top of Batch API discounted spend.`,
    ],
  });

  // Top 3 suitable model options
  const topAlternatives: ModelAlternative[] = eligibleAlternatives
    .slice(0, 3)
    .map(({ model, baseCost }, idx) => {
      const savingsVsCurrent = baselineDecimal.minus(baseCost);
      const pct = baselineDecimal.gt(0)
        ? savingsVsCurrent.div(baselineDecimal).mul(100)
        : new Decimal(0);
      return {
        model,
        qualityTier: model.qualityByTask[workload.taskType],
        estimatedMonthlyCost: roundUSD(baseCost),
        savingsVsCurrent: roundUSD(savingsVsCurrent),
        savingsPct: pct.toDecimalPlaces(1).toNumber(),
        isRecommended: model.id === recommendedModel.id,
        isCurrent: model.id === currentModel.id,
        recommendationReason:
          idx === 0
            ? `Lowest base cost option meeting your "${workload.qualityRequirement.replace(/_/g, " ")}" bar.`
            : model.provider === currentModel.provider
              ? `Drop-in ${model.hostLabel} option with minimal migration effort.`
              : `Competitive alternative at ${model.qualityByTask[workload.taskType]} quality tier.`,
        tradeOffs: buildTradeOffNote(model, currentModel, workload.taskType),
      };
    });

  const totalSavings = Decimal.max(0, baselineDecimal.minus(finalCost));
  const savingsPct = baselineDecimal.gt(0)
    ? totalSavings.div(baselineDecimal).mul(100)
    : new Decimal(0);

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    requestsPerMonth: workload.requestsPerMonth,
    avgInputTokens: workload.avgInputTokens,
    avgOutputTokens: workload.avgOutputTokens,
    currentModel,
    recommendedModel,
    routingTargetModel,
    hasMissingPricing: false,
    currentMonthlySpend: roundUSD(baselineDecimal),
    optimizedMonthlySpend: roundUSD(finalCost),
    monthlySavings: roundUSD(totalSavings),
    annualSavings: roundUSD(totalSavings.mul(12)),
    savingsPct: savingsPct.toDecimalPlaces(1).toNumber(),
    steps,
    topAlternatives,
    leverSavings: {
      modelDowngrade: roundUSD(downgradeSavings),
      promptCaching: roundUSD(cacheSavings),
      batchPricing: roundUSD(batchSavings),
      smartRouting: roundUSD(routingSavings),
      committedCapacity: roundUSD(committedSavings),
    },
  };
}

export function optimizePortfolio(
  workloads: WorkloadLine[],
  options?: OptimizeOptions
): PortfolioOptimizationResult {
  const results = workloads.map((w) => optimizeWorkload(w, options));

  const currentTotal = results.reduce(
    (acc, r) => acc.plus(new Decimal(r.currentMonthlySpend)),
    new Decimal(0)
  );
  const optimizedTotal = results.reduce(
    (acc, r) => acc.plus(new Decimal(r.optimizedMonthlySpend)),
    new Decimal(0)
  );
  const monthlySavings = Decimal.max(0, currentTotal.minus(optimizedTotal));
  const savingsPct = currentTotal.gt(0)
    ? monthlySavings.div(currentTotal).mul(100)
    : new Decimal(0);

  const leverTotals = results.reduce(
    (acc, r) => ({
      modelDowngrade: acc.modelDowngrade.plus(r.leverSavings.modelDowngrade),
      promptCaching: acc.promptCaching.plus(r.leverSavings.promptCaching),
      batchPricing: acc.batchPricing.plus(r.leverSavings.batchPricing),
      smartRouting: acc.smartRouting.plus(r.leverSavings.smartRouting),
      committedCapacity: acc.committedCapacity.plus(r.leverSavings.committedCapacity),
    }),
    {
      modelDowngrade: new Decimal(0),
      promptCaching: new Decimal(0),
      batchPricing: new Decimal(0),
      smartRouting: new Decimal(0),
      committedCapacity: new Decimal(0),
    }
  );

  const currentRounded = roundUSD(currentTotal);
  const optimizedRounded = roundUSD(optimizedTotal);
  const savingsRounded = roundUSD(monthlySavings);

  return {
    workloads: results,
    currentMonthlySpend: currentRounded,
    optimizedMonthlySpend: optimizedRounded,
    monthlySavings: savingsRounded,
    annualSavings: roundUSD(monthlySavings.mul(12)),
    savingsPct: savingsPct.toDecimalPlaces(1).toNumber(),
    leverSavings: {
      modelDowngrade: roundUSD(leverTotals.modelDowngrade),
      promptCaching: roundUSD(leverTotals.promptCaching),
      batchPricing: roundUSD(leverTotals.batchPricing),
      smartRouting: roundUSD(leverTotals.smartRouting),
      committedCapacity: roundUSD(leverTotals.committedCapacity),
    },
    assumptions: [
      "Optimizations are applied sequentially: model downgrade → prompt caching → batch pricing → smart routing → committed capacity (20%).",
      "Each lever operates strictly on the remaining workload cost so savings are never double-counted.",
      "Incompatible discounts (such as non-stackable batch + cache on OpenAI/Gemini/Groq, or committed capacity on batch spend) are never combined.",
      "Model prices come from official provider pricing pages verified on 2026-12-23. DeepSeek uses peak standard rates as a conservative baseline.",
    ],
    pricingVerifiedDate: PRICING_VERIFIED_DATE,
    showMeterlinePitch: savingsRounded > 1000,
    showAlreadyEfficientBanner: currentRounded > 0 && (savingsRounded < 50 || savingsPct.lt(5)),
    hasAnyMissingPricing: results.some((r) => r.hasMissingPricing),
  };
}
