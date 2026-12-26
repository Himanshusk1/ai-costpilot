export type PlanId = "free" | "starter" | "pro" | "agency";

export type FeatureKey =
  | "basic_calculator"
  | "saved_reports"
  | "csv_import"
  | "spending_dashboard"
  | "budget_alerts"
  | "multiple_workspaces"
  | "advanced_reports"
  | "weekly_summaries"
  | "team_members"
  | "client_workspaces"
  | "white_label_reports"
  | "export_reports"
  | "priority_support";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  monthlyPriceUsd: number;
  maxSavedReports: number; // -1 = unlimited
  maxCsvImportsPerMonth: number; // -1 = unlimited
  maxWorkspaces: number; // -1 = unlimited
  features: FeatureKey[];
  highlights: string[];
  recommended?: boolean;
}

/**
 * Central configurable SaaS plan definitions & entitlements.
 * Never hardcode plan limits or feature gates elsewhere in the app.
 */
export const PLAN_CATALOGUE: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Core calculator for individuals and quick audits.",
    monthlyPriceInr: 0,
    monthlyPriceUsd: 0,
    maxSavedReports: 1,
    maxCsvImportsPerMonth: 1,
    maxWorkspaces: 1,
    features: ["basic_calculator", "saved_reports", "csv_import"],
    highlights: [
      "Unlimited calculator access (no login required)",
      "Basic model comparisons across 6 providers",
      "1 saved report after registration",
      "1 CSV import preview per month",
    ],
  },
  starter: {
    id: "starter",
    name: "Starter",
    tagline: "For indie builders & small teams tracking monthly spend.",
    monthlyPriceInr: 499,
    monthlyPriceUsd: 6,
    maxSavedReports: -1,
    maxCsvImportsPerMonth: 25,
    maxWorkspaces: 1,
    features: [
      "basic_calculator",
      "saved_reports",
      "csv_import",
      "spending_dashboard",
      "budget_alerts",
      "export_reports",
    ],
    highlights: [
      "Unlimited saved & shareable reports",
      "Monthly AI spending dashboard",
      "Up to 25 CSV usage imports / month",
      "Email budget alerts (50 / 75 / 90 / 100%)",
      "1 workspace",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "For growing product & engineering teams optimizing spend.",
    monthlyPriceInr: 1499,
    monthlyPriceUsd: 19,
    maxSavedReports: -1,
    maxCsvImportsPerMonth: -1,
    maxWorkspaces: 5,
    recommended: true,
    features: [
      "basic_calculator",
      "saved_reports",
      "csv_import",
      "spending_dashboard",
      "budget_alerts",
      "multiple_workspaces",
      "advanced_reports",
      "weekly_summaries",
      "team_members",
      "export_reports",
    ],
    highlights: [
      "Everything in Starter",
      "Up to 5 project workspaces",
      "Unlimited CSV usage imports",
      "Detailed provider & model breakdown",
      "Weekly spending summary emails",
      "Team member collaboration (schema ready)",
    ],
  },
  agency: {
    id: "agency",
    name: "Agency",
    tagline: "For AI consultancies managing multiple client accounts.",
    monthlyPriceInr: 2999,
    monthlyPriceUsd: 39,
    maxSavedReports: -1,
    maxCsvImportsPerMonth: -1,
    maxWorkspaces: 25,
    features: [
      "basic_calculator",
      "saved_reports",
      "csv_import",
      "spending_dashboard",
      "budget_alerts",
      "multiple_workspaces",
      "advanced_reports",
      "weekly_summaries",
      "team_members",
      "client_workspaces",
      "white_label_reports",
      "export_reports",
      "priority_support",
    ],
    highlights: [
      "Everything in Pro",
      "Up to 25 client workspaces",
      "Client-wise cost attribution reports",
      "White-label shareable & printable PDF reports",
      "Hide internal pricing notes in client view",
      "Priority support",
    ],
  },
};

export const PLAN_LIST: PlanDefinition[] = [
  PLAN_CATALOGUE.free,
  PLAN_CATALOGUE.starter,
  PLAN_CATALOGUE.pro,
  PLAN_CATALOGUE.agency,
];

export function getPlan(planId: string | null | undefined): PlanDefinition {
  if (planId && planId in PLAN_CATALOGUE) {
    return PLAN_CATALOGUE[planId as PlanId];
  }
  return PLAN_CATALOGUE.free;
}

export function hasFeature(planId: PlanId, feature: FeatureKey): boolean {
  return getPlan(planId).features.includes(feature);
}

export function formatInr(amount: number): string {
  if (amount === 0) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function resolveEffectivePlan(params: {
  planId: PlanId;
  status: string;
  currentPeriodEnd?: string | null;
}): PlanId {
  if (params.planId === "free") return "free";
  if (params.status === "active" || params.status === "trialing") {
    if (params.currentPeriodEnd) {
      const end = new Date(params.currentPeriodEnd).getTime();
      if (Number.isFinite(end) && end < Date.now()) {
        return "free";
      }
    }
    return params.planId;
  }
  // cancelled subscriptions retain access only until currentPeriodEnd
  if (params.status === "cancelled" && params.currentPeriodEnd) {
    const end = new Date(params.currentPeriodEnd).getTime();
    if (Number.isFinite(end) && end >= Date.now()) {
      return params.planId;
    }
  }
  return "free";
}
