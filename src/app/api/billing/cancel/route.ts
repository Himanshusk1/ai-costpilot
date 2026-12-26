import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { applyVerifiedSubscriptionUpdate, getUserSubscription } from "@/lib/saas-store";

export async function POST() {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { record } = await getUserSubscription(session.userId);
  if (record.planId === "free") {
    return NextResponse.json({ error: "No active paid subscription to cancel." }, { status: 400 });
  }

  const updated = await applyVerifiedSubscriptionUpdate({
    userId: session.userId,
    planId: record.planId,
    provider: record.provider === "stripe" ? "stripe" : "razorpay",
    status: "cancelled",
    providerSubscriptionId: record.providerSubscriptionId ?? undefined,
    currentPeriodEnd: record.currentPeriodEnd ?? new Date().toISOString(),
  });

  return NextResponse.json({
    subscription: updated,
    message: "Subscription marked cancelled. Access remains until the end of the current billing period.",
  });
}
