import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";
import type { PortfolioOptimizationResult, WorkloadLine } from "./types";
import type { StoredReportRecord } from "./public-report";

let cachedSupabase: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  if (!cachedSupabase) {
    cachedSupabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedSupabase;
}

// Ephemeral in-memory fallback used ONLY when Supabase env vars are not configured (e.g. local dev without DB).
const globalStore = globalThis as unknown as {
  __meterlineReports?: Map<string, StoredReportRecord>;
  __meterlineAlerts?: Array<{
    id: string;
    email: string;
    provider?: string;
    modelId?: string;
    targetSavingsPct: number;
    createdAt: string;
  }>;
};

function getMemoryReports(): Map<string, StoredReportRecord> {
  if (!globalStore.__meterlineReports) {
    globalStore.__meterlineReports = new Map();
  }
  return globalStore.__meterlineReports;
}

function getMemoryAlerts() {
  if (!globalStore.__meterlineAlerts) {
    globalStore.__meterlineAlerts = [];
  }
  return globalStore.__meterlineAlerts;
}

export interface SaveReportInput {
  title: string;
  workloads: WorkloadLine[];
  result: PortfolioOptimizationResult;
  includeCommittedCapacity: boolean;
  email: string;
  companyName?: string;
  jobRole?: string;
  monthlySpendBand?: string;
}

export async function saveReport(input: SaveReportInput): Promise<{
  id: string;
  persistence: "supabase" | "memory";
}> {
  const id = nanoid(10);
  const createdAt = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error: reportError } = await supabase.from("reports").insert({
      id,
      title: input.title,
      current_monthly_spend: input.result.currentMonthlySpend,
      optimized_monthly_spend: input.result.optimizedMonthlySpend,
      monthly_savings: input.result.monthlySavings,
      savings_pct: input.result.savingsPct,
      include_committed_capacity: input.includeCommittedCapacity,
      result_json: input.result,
      created_at: createdAt,
    });

    if (reportError) {
      throw new Error(`Supabase report insert failed: ${reportError.message}`);
    }

    const workloadRows = input.workloads.map((w, idx) => ({
      report_id: id,
      sort_order: idx,
      name: w.name,
      provider: w.provider,
      model_id: w.modelId,
      requests_per_month: w.requestsPerMonth,
      avg_input_tokens: w.avgInputTokens,
      avg_output_tokens: w.avgOutputTokens,
      task_type: w.taskType,
      quality_requirement: w.qualityRequirement,
      repeated_prefix_pct: w.repeatedPrefixPct,
      batch_eligible_pct: w.batchEligiblePct,
      smart_routing_pct: w.smartRoutingPct,
    }));

    const { error: wlError } = await supabase.from("workload_lines").insert(workloadRows);
    if (wlError) {
      throw new Error(`Supabase workload_lines insert failed: ${wlError.message}`);
    }

    const { error: leadError } = await supabase.from("leads").insert({
      report_id: id,
      email: input.email,
      company_name: input.companyName || null,
      job_role: input.jobRole || null,
      monthly_spend_band: input.monthlySpendBand || null,
      created_at: createdAt,
    });

    if (leadError) {
      throw new Error(`Supabase lead insert failed: ${leadError.message}`);
    }

    return { id, persistence: "supabase" };
  }

  getMemoryReports().set(id, {
    id,
    title: input.title,
    createdAt,
    workloads: input.workloads,
    result: input.result,
    includeCommittedCapacity: input.includeCommittedCapacity,
    leadEmail: input.email,
    companyName: input.companyName,
    jobRole: input.jobRole,
    monthlySpendBand: input.monthlySpendBand,
  });

  return { id, persistence: "memory" };
}

export async function getReportById(id: string): Promise<StoredReportRecord | null> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) return null;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data: report, error } = await supabase
      .from("reports")
      .select("id, title, created_at, include_committed_capacity, result_json")
      .eq("id", id)
      .maybeSingle();

    if (error || !report) return null;

    const { data: lines } = await supabase
      .from("workload_lines")
      .select("*")
      .eq("report_id", id)
      .order("sort_order", { ascending: true });

    const workloads: WorkloadLine[] = (lines ?? []).map((row) => ({
      id: String(row.id),
      name: row.name,
      provider: row.provider,
      modelId: row.model_id,
      requestsPerMonth: Number(row.requests_per_month),
      avgInputTokens: Number(row.avg_input_tokens),
      avgOutputTokens: Number(row.avg_output_tokens),
      taskType: row.task_type,
      qualityRequirement: row.quality_requirement,
      repeatedPrefixPct: Number(row.repeated_prefix_pct),
      batchEligiblePct: Number(row.batch_eligible_pct),
      smartRoutingPct: Number(row.smart_routing_pct ?? 0),
    }));

    return {
      id: report.id,
      title: report.title,
      createdAt: report.created_at,
      workloads,
      result: report.result_json as PortfolioOptimizationResult,
      includeCommittedCapacity: Boolean(report.include_committed_capacity),
    };
  }

  return getMemoryReports().get(id) ?? null;
}

export async function savePriceAlert(input: {
  email: string;
  provider?: string;
  modelId?: string;
  targetSavingsPct: number;
}): Promise<{ id: string; persistence: "supabase" | "memory" }> {
  const id = nanoid(10);
  const createdAt = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase.from("price_alert_subscriptions").insert({
      id,
      email: input.email,
      provider: input.provider || null,
      model_id: input.modelId || null,
      target_savings_pct: input.targetSavingsPct,
      created_at: createdAt,
    });
    if (error) {
      throw new Error(`Supabase price alert insert failed: ${error.message}`);
    }
    return { id, persistence: "supabase" };
  }

  getMemoryAlerts().push({
    id,
    email: input.email,
    provider: input.provider,
    modelId: input.modelId,
    targetSavingsPct: input.targetSavingsPct,
    createdAt,
  });

  return { id, persistence: "memory" };
}
