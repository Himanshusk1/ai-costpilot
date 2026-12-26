export interface HealthScoreFactor {
  label: string;
  earned: number;
  max: number;
  reason: string;
}

export interface AiHealthScoreResult {
  score: number;
  grade: "Strong" | "Developing" | "Needs Attention";
  factors: HealthScoreFactor[];
  methodologyNote: string;
}

/**
 * Transparent, formula-driven AI Cost Health Score (0–100).
 * Calculated purely from observable workspace telemetry — never arbitrary AI guesses.
 */
export function calculateAiHealthScore(input: {
  hasImportedUsage: boolean;
  hasSavedReport: boolean;
  hasEnabledBudgetAlert: boolean;
  currentMonthSpendUsd: number;
  modelledSavingsMonthlyUsd: number;
}): AiHealthScoreResult {
  const factors: HealthScoreFactor[] = [
    {
      label: "Actual Usage Visibility",
      earned: input.hasImportedUsage ? 30 : 0,
      max: 30,
      reason: input.hasImportedUsage
        ? "Verified CSV usage records are imported."
        : "Import a billing CSV to replace estimates with actual usage.",
    },
    {
      label: "Budget Guardrails",
      earned: input.hasEnabledBudgetAlert ? 25 : 0,
      max: 25,
      reason: input.hasEnabledBudgetAlert
        ? "At least one monthly budget alert is enabled."
        : "Enable a budget threshold alert (50 / 75 / 90 / 100%).",
    },
    {
      label: "Optimization Audit",
      earned: input.hasSavedReport ? 20 : 0,
      max: 20,
      reason: input.hasSavedReport
        ? "Saved optimization report is on file."
        : "Save a cost optimization report from the calculator.",
    },
    {
      label: "Efficiency Headroom",
      earned:
        input.currentMonthSpendUsd <= 0
          ? 10
          : input.modelledSavingsMonthlyUsd / Math.max(1, input.currentMonthSpendUsd) <= 0.15
            ? 25
            : input.modelledSavingsMonthlyUsd / Math.max(1, input.currentMonthSpendUsd) <= 0.4
              ? 15
              : 5,
      max: 25,
      reason:
        input.currentMonthSpendUsd <= 0
          ? "Neutral baseline (10/25) until actual spend is imported."
          : "Higher score when modelled uncaptured waste is a smaller share of spend.",
    },
  ];

  const score = factors.reduce((sum, f) => sum + f.earned, 0);
  const grade =
    score >= 75 ? "Strong" : score >= 45 ? "Developing" : "Needs Attention";

  return {
    score,
    grade,
    factors,
    methodologyNote:
      "Transparent sum of 4 observable factors (Visibility 30, Guardrails 25, Audit 20, Efficiency 25).",
  };
}
