import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromCookies } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";
import { getUserSubscription, updateReportVisibility } from "@/lib/saas-store";

const patchSchema = z.object({
  isPublic: z.boolean().optional(),
  isWhiteLabel: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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
    return NextResponse.json({ error: "Invalid visibility payload." }, { status: 400 });
  }

  if (parsed.data.isWhiteLabel) {
    const { effectivePlan } = await getUserSubscription(session.userId);
    if (!hasFeature(effectivePlan, "white_label_reports")) {
      return NextResponse.json(
        { error: "White-label reports require the Agency plan (₹2,999/mo)." },
        { status: 403 }
      );
    }
  }

  const { id } = await context.params;
  const updated = updateReportVisibility(session.userId, id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Report not found or not owned by your account." },
      { status: 404 }
    );
  }
  return NextResponse.json({ report: updated });
}
