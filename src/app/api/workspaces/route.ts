import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromCookies } from "@/lib/auth";
import { getPlan, hasFeature } from "@/lib/plans";
import {
  createWorkspace,
  deleteWorkspace,
  getUserSubscription,
  listWorkspaces,
} from "@/lib/saas-store";

const createSchema = z.object({
  name: z.string().trim().min(1, "Workspace name required").max(100),
  isClientWorkspace: z.boolean().optional().default(false),
  clientName: z.string().trim().max(100).optional(),
  hideInternalNotes: z.boolean().optional().default(false),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [workspaces, { effectivePlan }] = await Promise.all([
    listWorkspaces(session.userId),
    getUserSubscription(session.userId),
  ]);
  return NextResponse.json({
    workspaces,
    plan: getPlan(effectivePlan),
  });
}

export async function POST(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid workspace input." },
      { status: 400 }
    );
  }

  const [{ effectivePlan }, existing] = await Promise.all([
    getUserSubscription(session.userId),
    listWorkspaces(session.userId),
  ]);
  const plan = getPlan(effectivePlan);

  if (plan.maxWorkspaces !== -1 && existing.length >= plan.maxWorkspaces) {
    return NextResponse.json(
      {
        error: `Your ${plan.name} plan allows up to ${plan.maxWorkspaces} workspace(s). Upgrade to Pro or Agency to add more.`,
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 403 }
    );
  }

  if (parsed.data.isClientWorkspace && !hasFeature(effectivePlan, "client_workspaces")) {
    return NextResponse.json(
      {
        error: "Client workspaces require the Agency plan (₹2,999/mo).",
        code: "FEATURE_LOCKED",
      },
      { status: 403 }
    );
  }

  const created = await createWorkspace({
    ownerUserId: session.userId,
    name: parsed.data.name,
    isClientWorkspace: parsed.data.isClientWorkspace,
    clientName: parsed.data.clientName,
    hideInternalNotes: parsed.data.hideInternalNotes,
  });

  return NextResponse.json({ workspace: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing workspace id." }, { status: 400 });

  const existing = await listWorkspaces(session.userId);
  if (existing.length <= 1) {
    return NextResponse.json(
      { error: "You must keep at least one workspace." },
      { status: 400 }
    );
  }

  const deleted = await deleteWorkspace(session.userId, id);
  if (!deleted) {
    return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
