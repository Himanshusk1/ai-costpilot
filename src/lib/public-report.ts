import type { PortfolioOptimizationResult, WorkloadLine } from "./types";

export interface StoredReportRecord {
  id: string;
  title: string;
  createdAt: string;
  workloads: WorkloadLine[];
  result: PortfolioOptimizationResult;
  includeCommittedCapacity: boolean;
  // Private lead fields — NEVER exposed in public serialization
  leadEmail?: string;
  companyName?: string;
  jobRole?: string;
  monthlySpendBand?: string;
}

export interface PublicReportDTO {
  id: string;
  title: string;
  createdAt: string;
  workloads: WorkloadLine[];
  result: PortfolioOptimizationResult;
  includeCommittedCapacity: boolean;
}

/**
 * Explicitly allowlists ONLY safe, non-PII fields for public shareable reports.
 * Never includes email, companyName, jobRole, or monthlySpendBand.
 */
export function serializePublicReport(record: StoredReportRecord): PublicReportDTO {
  return {
    id: record.id,
    title: record.title,
    createdAt: record.createdAt,
    workloads: record.workloads.map((w) => ({
      id: w.id,
      name: w.name,
      provider: w.provider,
      modelId: w.modelId,
      requestsPerMonth: w.requestsPerMonth,
      avgInputTokens: w.avgInputTokens,
      avgOutputTokens: w.avgOutputTokens,
      taskType: w.taskType,
      qualityRequirement: w.qualityRequirement,
      repeatedPrefixPct: w.repeatedPrefixPct,
      batchEligiblePct: w.batchEligiblePct,
      smartRoutingPct: w.smartRoutingPct,
    })),
    result: record.result,
    includeCommittedCapacity: record.includeCommittedCapacity,
  };
}
