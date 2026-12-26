export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "open_weight";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code_generation"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type QualityTier = "frontier" | "strong" | "capable" | "basic";

export type ModelSizeTier = "flagship" | "mid" | "small";

export interface ModelPricing {
  /** USD per 1M input tokens (null if unpublished/unknown) */
  inputPerMillion: number | null;
  /** USD per 1M output tokens (null if unpublished/unknown) */
  outputPerMillion: number | null;
  /** USD per 1M cached input read tokens (null if not offered) */
  cacheReadPerMillion: number | null;
  /** USD per 1M cached input write tokens (null if no extra write fee or not offered) */
  cacheWritePerMillion: number | null;
  /** Fractional discount for async batch processing, e.g. 0.5 = 50% off (null if unavailable) */
  batchDiscountFraction: number | null;
  /** Whether prompt caching can stack with batch pricing per official provider rules */
  batchStacksWithCache: boolean;
  /** Whether committed capacity discount (20%) is eligible on standard list-price spend */
  committedCapacityEligible: boolean;
}

export interface ModelDefinition {
  id: string;
  provider: ProviderId;
  hostLabel: string;
  displayName: string;
  sizeTier: ModelSizeTier;
  contextWindow: number;
  pricing: ModelPricing;
  qualityByTask: Record<TaskType, QualityTier>;
  pricingSourceUrl: string;
  lastVerifiedDate: string;
  notes?: string;
}

export interface WorkloadLine {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 100 */
  repeatedPrefixPct: number;
  /** 0 to 100 */
  batchEligiblePct: number;
  /** 0 to 100 — share of simple requests suitable for smart routing */
  smartRoutingPct: number;
  /** Fields inferred by AI intake so the review UI can highlight them */
  inferredFields?: string[];
}

export interface OptimizationStepBreakdown {
  lever:
    | "model_downgrade"
    | "prompt_caching"
    | "batch_pricing"
    | "smart_routing"
    | "committed_capacity";
  label: string;
  costBefore: number;
  savings: number;
  costAfter: number;
  applied: boolean;
  explanation: string;
  assumptions: string[];
}

export interface ModelAlternative {
  model: ModelDefinition;
  qualityTier: QualityTier;
  estimatedMonthlyCost: number;
  savingsVsCurrent: number;
  savingsPct: number;
  recommendationReason: string;
  tradeOffs: string;
  isRecommended: boolean;
  isCurrent: boolean;
}

export interface WorkloadCostResult {
  workloadId: string;
  workloadName: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  currentModel: ModelDefinition | null;
  recommendedModel: ModelDefinition | null;
  routingTargetModel: ModelDefinition | null;
  hasMissingPricing: boolean;
  pricingWarning?: string;
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  steps: OptimizationStepBreakdown[];
  topAlternatives: ModelAlternative[];
  /** Non-overlapping savings attributed strictly in pipeline order */
  leverSavings: {
    modelDowngrade: number;
    promptCaching: number;
    batchPricing: number;
    smartRouting: number;
    committedCapacity: number;
  };
}

export interface PortfolioOptimizationResult {
  workloads: WorkloadCostResult[];
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  leverSavings: {
    modelDowngrade: number;
    promptCaching: number;
    batchPricing: number;
    smartRouting: number;
    committedCapacity: number;
  };
  assumptions: string[];
  pricingVerifiedDate: string;
  showMeterlinePitch: boolean;
  showAlreadyEfficientBanner: boolean;
  hasAnyMissingPricing: boolean;
}
