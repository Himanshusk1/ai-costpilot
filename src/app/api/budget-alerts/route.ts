import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromCookies } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";
import {
  createBudgetAlert,
  deleteBudgetAlert,
  getUserSubscription,
  listAlertEvents,
  listBudgetAlerts,
  listWorkspaces,
  toggleBudgetAlert,
} from "@/lib/saas-store";

const createSchema = z.object({
  name: z.string().trim().min(1).max(100),
  workspaceId: z.string().optional(),
  monthlyBudgetUsd: z.coerce.number().finite().positive().max(10_000_000),
  thresholds: z
    .array(z.number().int().min(1).max(200))
    .min(1)
    .max(6)
    .default([50, 75, 90, 100]),
});

const patchSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean(),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [alerts, events, { effectivePlan }] = await Promise.all([
    listBudgetAlerts(session.userId),
    listAlertEvents(session.userId),
    getUserSubscription(session.userId),
  ]);
  return NextResponse.json({
    alerts,
    events,
    canConfigure: hasFeature(effectivePlan, "budget_alerts"),
  });
}

export async function POST(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { effectivePlan } = await getUserSubscription(session.userId);
  if (!hasFeature(effectivePlan, "budget_alerts")) {
    return NextResponse.json(
      {
        error: "Budget email alerts require the Starter plan (₹499/mo) or higher.",
        code: "FEATURE_LOCKED",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid alert config." },
      { status: 400 }
    );
  }

  const workspaces = await listWorkspaces(session.userId);
  const ws = workspaces.find((w) => w.id === parsed.data.workspaceId) ?? workspaces[0];
  if (!ws) return NextResponse.json({ error: "No workspace found." }, { status: 400 });

  const alert = await createBudgetAlert({
    userId: session.userId,
    workspaceId: ws.id,
    name: parsed.data.name,
    monthlyBudgetUsd: parsed.data.monthlyBudgetUsd,
    thresholds: Array.from(new Set(parsed.data.thresholds)).sort((a, b) => a - b),
  });

  return NextResponse.json({ alert }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const ok = await toggleBudgetAlert(session.userId, parsed.data.id, parsed.data.enabled);
  if (!ok) return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing alert id." }, { status: 400 });

  const ok = await deleteBudgetAlert(session.userId, id);
  if (!ok) return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
