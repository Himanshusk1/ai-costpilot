import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromCookies } from "@/lib/auth";
import { parseUsageCsv, type ColumnMapping } from "@/lib/csv-import";
import { getPlan } from "@/lib/plans";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendBudgetAlertEmail } from "@/lib/saas-email";
import {
  evaluateBudgetAlertsForUser,
  findUserById,
  getUserSubscription,
  hasDuplicateImportHash,
  listBudgetAlerts,
  listUserImports,
  listWorkspaces,
  saveUsageImport,
} from "@/lib/saas-store";

const importRequestSchema = z.object({
  mode: z.enum(["preview", "commit"]),
  fileName: z.string().trim().min(1).max(140),
  csvContent: z.string().min(1).max(2_200_000),
  workspaceId: z.string().optional(),
  mapping: z
    .object({
      date: z.string().optional(),
      provider: z.string().optional(),
      model: z.string().optional(),
      inputTokens: z.string().optional(),
      outputTokens: z.string().optional(),
      requests: z.string().optional(),
      costUsd: z.string().optional(),
    })
    .optional(),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const imports = await listUserImports(session.userId);
  return NextResponse.json({ imports });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`csv:${ip}`, { limit: 30, windowMs: 60 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many CSV requests." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = importRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid CSV import payload." },
      { status: 400 }
    );
  }

  const fileName = parsed.data.fileName.toLowerCase();
  if (!fileName.endsWith(".csv") && !fileName.endsWith(".txt")) {
    return NextResponse.json(
      { error: "Only .csv files are permitted." },
      { status: 400 }
    );
  }

  const result = parseUsageCsv(
    parsed.data.csvContent,
    parsed.data.mapping as Partial<ColumnMapping> | undefined
  );

  // Preview mode works anonymously so free visitors can test CSV import before signing up
  if (parsed.data.mode === "preview") {
    return NextResponse.json({
      mode: "preview",
      headers: result.headers,
      detectedFormat: result.detectedFormat,
      suggestedMapping: result.suggestedMapping,
      previewRows: result.previewRows,
      totalValidRows: result.allRows.length,
      totalCostUsd: Number(
        result.allRows.reduce((s, r) => s + r.costUsd, 0).toFixed(4)
      ),
      errors: result.errors,
      fileHash: result.fileHash,
    });
  }

  // Commit mode requires authenticated account + plan limit check
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to save imported CSV usage to your dashboard." },
      { status: 401 }
    );
  }

  if (result.allRows.length === 0) {
    return NextResponse.json(
      {
        error: result.errors[0] || "No valid usage rows found in CSV.",
        errors: result.errors,
      },
      { status: 400 }
    );
  }

  const { effectivePlan } = await getUserSubscription(session.userId);
  const plan = getPlan(effectivePlan);
  const existingImports = await listUserImports(session.userId);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const thisMonthCount = existingImports.filter((i) =>
    i.createdAt.startsWith(thisMonth)
  ).length;

  if (
    plan.maxCsvImportsPerMonth !== -1 &&
    thisMonthCount >= plan.maxCsvImportsPerMonth
  ) {
    return NextResponse.json(
      {
        error: `Your ${plan.name} plan allows ${plan.maxCsvImportsPerMonth} CSV import(s) per month. Upgrade on /pricing to import more.`,
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 403 }
    );
  }

  const isDuplicate = await hasDuplicateImportHash(session.userId, result.fileHash);
  if (isDuplicate) {
    return NextResponse.json(
      {
        error: "This exact CSV file has already been imported (duplicate detected by SHA-256 hash).",
        code: "DUPLICATE_IMPORT",
      },
      { status: 409 }
    );
  }

  const workspaces = await listWorkspaces(session.userId);
  const targetWorkspace =
    workspaces.find((w) => w.id === parsed.data.workspaceId) ?? workspaces[0];
  if (!targetWorkspace) {
    return NextResponse.json({ error: "No workspace found." }, { status: 400 });
  }

  const saved = await saveUsageImport({
    userId: session.userId,
    workspaceId: targetWorkspace.id,
    fileName: parsed.data.fileName,
    fileHash: result.fileHash,
    detectedFormat: result.detectedFormat,
    rows: result.allRows,
  });

  // Evaluate budget alerts honestly against newly imported spend
  const triggered = await evaluateBudgetAlertsForUser(session.userId);
  if (triggered.length > 0) {
    const [user, alerts] = await Promise.all([
      findUserById(session.userId),
      listBudgetAlerts(session.userId),
    ]);
    if (user) {
      for (const evt of triggered) {
        const alert = alerts.find((a) => a.id === evt.alertId);
        void sendBudgetAlertEmail({
          to: user.email,
          alertName: alert?.name || "Monthly AI Budget",
          thresholdPct: evt.thresholdPct,
          spendUsd: evt.spendUsd,
          budgetUsd: evt.budgetUsd,
        });
      }
    }
  }

  return NextResponse.json(
    {
      mode: "commit",
      import: saved,
      errors: result.errors,
      triggeredAlerts: triggered.length,
    },
    { status: 201 }
  );
}
