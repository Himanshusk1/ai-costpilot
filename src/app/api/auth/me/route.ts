import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { findUserById, getUserSubscription } from "@/lib/saas-store";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const user = await findUserById(session.userId);
  if (!user) {
    return NextResponse.json({ user: null });
  }

  const { record, effectivePlan } = await getUserSubscription(user.id);
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      effectivePlan,
      subscriptionStatus: record.status,
      currentPeriodEnd: record.currentPeriodEnd ?? null,
      createdAt: user.createdAt,
    },
  });
}
