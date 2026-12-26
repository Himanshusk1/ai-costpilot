import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { optimizePortfolio } from "@/lib/cost-engine";
import { sendSavedReportEmail } from "@/lib/email";
import { getPlan } from "@/lib/plans";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getUserSubscription,
  listOwnedReports,
  registerOwnedReport,
} from "@/lib/saas-store";
import { saveReportRequestSchema } from "@/lib/schemas";
import { saveReport } from "@/lib/storage";

const MAX_BODY_BYTES = 64_000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reports:${ip}`, {
    limit: 15,
    windowMs: 60 * 60 * 1000,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many saved reports from this IP. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Payload too large." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = saveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check the form fields." },
      { status: 400 }
    );
  }

  // Honeypot abuse check
  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ error: "Request rejected." }, { status: 400 });
  }

  const result = optimizePortfolio(parsed.data.workloads, {
    includeCommittedCapacity: parsed.data.includeCommittedCapacity,
  });

  const title =
    parsed.data.title ||
    `${parsed.data.workloads.length} Workload${parsed.data.workloads.length === 1 ? "" : "s"} Cost Optimization Report`;

  const session = await getSessionFromCookies();
  if (session) {
    const { effectivePlan } = await getUserSubscription(session.userId);
    const plan = getPlan(effectivePlan);
    const owned = listOwnedReports(session.userId);
    if (plan.maxSavedReports !== -1 && owned.length >= plan.maxSavedReports) {
      return NextResponse.json(
        {
          error: `Your ${plan.name} plan allows ${plan.maxSavedReports} saved report. Upgrade to Starter for unlimited saved reports.`,
          code: "PLAN_LIMIT_REACHED",
        },
        { status: 403 }
      );
    }
  }

  try {
    const { id, persistence } = await saveReport({
      title,
      workloads: parsed.data.workloads,
      result,
      includeCommittedCapacity: parsed.data.includeCommittedCapacity,
      email: parsed.data.email,
      companyName: parsed.data.companyName || undefined,
      jobRole: parsed.data.jobRole || undefined,
      monthlySpendBand: parsed.data.monthlySpendBand || undefined,
    });

    if (session) {
      registerOwnedReport({
        id,
        title,
        ownerUserId: session.userId,
        isPublic: true,
        isWhiteLabel: false,
        currentMonthlySpend: result.currentMonthlySpend,
        optimizedMonthlySpend: result.optimizedMonthlySpend,
        monthlySavings: result.monthlySavings,
        savingsPct: result.savingsPct,
        createdAt: new Date().toISOString(),
        workloads: parsed.data.workloads,
        result,
      });
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      new URL(request.url).origin;
    const reportUrl = `${appUrl}/report/${id}`;

    const emailStatus = await sendSavedReportEmail({
      to: parsed.data.email,
      reportUrl,
      reportTitle: title,
      currentMonthlySpend: result.currentMonthlySpend,
      optimizedMonthlySpend: result.optimizedMonthlySpend,
      monthlySavings: result.monthlySavings,
      savingsPct: result.savingsPct,
    });

    return NextResponse.json(
      {
        id,
        reportPath: `/report/${id}`,
        reportUrl,
        emailSent: emailStatus.sent,
        emailNote: emailStatus.reason,
        persistence,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("[api/reports] save error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Could not save your report right now. Please try again." },
      { status: 500 }
    );
  }
}
