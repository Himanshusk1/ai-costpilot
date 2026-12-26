import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/billing";
import { getPlan, type PlanId } from "@/lib/plans";
import {
  sendPaymentFailureEmail,
  sendSubscriptionConfirmationEmail,
} from "@/lib/saas-email";
import { applyVerifiedSubscriptionUpdate, findUserById } from "@/lib/saas-store";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid or missing Razorpay webhook signature." },
      { status: 401 }
    );
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          amount?: number;
          currency?: string;
          notes?: { user_id?: string; plan_id?: PlanId };
        };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const entity = event.payload?.payment?.entity;
  const userId = entity?.notes?.user_id;
  const planId = entity?.notes?.plan_id;
  if (!userId || !planId) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const user = await findUserById(userId);
  const plan = getPlan(planId);

  if (event.event === "payment.captured" || event.event === "subscription.charged") {
    await applyVerifiedSubscriptionUpdate({
      userId,
      planId,
      provider: "razorpay",
      status: "active",
      currentPeriodEnd: periodEnd,
      payment: {
        providerPaymentId: entity?.id || `rzp_${Date.now()}`,
        amount: (entity?.amount ?? 0) / 100,
        currency: entity?.currency || "INR",
        status: "verified",
      },
    });
    if (user) void sendSubscriptionConfirmationEmail(user.email, plan.name);
  } else if (event.event === "payment.failed") {
    await applyVerifiedSubscriptionUpdate({
      userId,
      planId,
      provider: "razorpay",
      status: "past_due",
      payment: {
        providerPaymentId: entity?.id || `rzp_fail_${Date.now()}`,
        amount: (entity?.amount ?? 0) / 100,
        currency: entity?.currency || "INR",
        status: "failed",
      },
    });
    if (user) void sendPaymentFailureEmail(user.email, plan.name);
  }

  return NextResponse.json({ received: true });
}
