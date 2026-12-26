import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { calculateAiHealthScore } from "@/lib/health-score";
import { getPlan } from "@/lib/plans";
import {
  getUserSubscription,
  listAlertEvents,
  listBudgetAlerts,
  listOwnedReports,
  listUserImports,
  listUserUsageRows,
  listWorkspaces,
} from "@/lib/saas-store";

export async function GET(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const workspaceFilter = searchParams.get("workspaceId") || undefined;

  const [{ record: subscription, effectivePlan }, workspaces, imports, usageRows, alerts, alertEvents] =
    await Promise.all([
      getUserSubscription(session.userId),
      listWorkspaces(session.userId),
      listUserImports(session.userId),
      listUserUsageRows(session.userId, workspaceFilter),
      listBudgetAlerts(session.userId),
      listAlertEvents(session.userId),
    ]);

  const ownedReports = listOwnedReports(session.userId);

  // Month aggregations (strictly labelled as imported/tracked actuals)
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const prevDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const previousMonth = prevDate.toISOString().slice(0, 7);

  let currentMonthSpendUsd = 0;
  let previousMonthSpendUsd = 0;
  let totalRequests = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  const byProvider = new Map<string, number>();
  const byModel = new Map<string, number>();
  const byMonth = new Map<string, number>();
  const byWorkspace = new Map<string, number>();

  for (const row of usageRows) {
    const month = row.date.slice(0, 7);
    if (month === currentMonth) currentMonthSpendUsd += row.costUsd;
    if (month === previousMonth) previousMonthSpendUsd += row.costUsd;
    totalRequests += row.requests;
    totalInputTokens += row.inputTokens;
    totalOutputTokens += row.outputTokens;
    byProvider.set(row.provider, (byProvider.get(row.provider) ?? 0) + row.costUsd);
    byModel.set(row.model, (byModel.get(row.model) ?? 0) + row.costUsd);
    byMonth.set(month, (byMonth.get(month) ?? 0) + row.costUsd);
    byWorkspace.set(row.workspaceId, (byWorkspace.get(row.workspaceId) ?? 0) + row.costUsd);
  }

  const wsNameMap = new Map(workspaces.map((w) => [w.id, w.name]));

  const modelledSavingsMonthlyUsd = ownedReports.reduce(
    (sum, r) => sum + r.monthlySavings,
    0
  );

  const healthScore = calculateAiHealthScore({
    hasImportedUsage: usageRows.length > 0,
    hasSavedReport: ownedReports.length > 0,
    hasEnabledBudgetAlert: alerts.some((a) => a.enabled),
    currentMonthSpendUsd,
    modelledSavingsMonthlyUsd,
  });

  return NextResponse.json({
    plan: getPlan(effectivePlan),
    subscription,
    healthScore,
    dataSourceNotice:
      usageRows.length > 0
        ? "Spending figures reflect imported CSV usage records. Potential savings come from saved calculator models and are estimates, not verified actual savings."
        : "No usage CSVs imported yet. Import a CSV to populate actual spend charts.",
    metrics: {
      currentMonthSpendUsd: Number(currentMonthSpendUsd.toFixed(2)),
      previousMonthSpendUsd: Number(previousMonthSpendUsd.toFixed(2)),
      estimatedAnnualSpendUsd: Number((currentMonthSpendUsd * 12).toFixed(2)),
      totalRequests,
      totalInputTokens,
      totalOutputTokens,
      modelledSavingsMonthlyUsd: Number(modelledSavingsMonthlyUsd.toFixed(2)),
    },
    charts: {
      byProvider: Array.from(byProvider.entries())
        .map(([provider, costUsd]) => ({ provider, costUsd: Number(costUsd.toFixed(2)) }))
        .sort((a, b) => b.costUsd - a.costUsd),
      byModel: Array.from(byModel.entries())
        .map(([model, costUsd]) => ({ model, costUsd: Number(costUsd.toFixed(2)) }))
        .sort((a, b) => b.costUsd - a.costUsd)
        .slice(0, 10),
      monthlyTrend: Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, costUsd]) => ({ month, costUsd: Number(costUsd.toFixed(2)) })),
      byWorkspace: Array.from(byWorkspace.entries()).map(([workspaceId, costUsd]) => ({
        workspaceId,
        workspaceName: wsNameMap.get(workspaceId) ?? "Workspace",
        costUsd: Number(costUsd.toFixed(2)),
      })),
    },
    workspaces,
    imports: imports.slice(0, 10),
    reports: ownedReports.slice(0, 20),
    alerts,
    alertEvents: alertEvents.slice(0, 10),
  });
}
