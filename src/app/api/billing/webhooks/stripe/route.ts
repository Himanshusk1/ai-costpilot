import { NextResponse } from "next/server";
import { verifyStripeWebhookSignature } from "@/lib/billing";
import { getPlan, type PlanId } from "@/lib/plans";
import {
  sendPaymentFailureEmail,
  sendSubscriptionConfirmationEmail,
} from "@/lib/saas-email";
import { applyVerifiedSubscriptionUpdate, findUserById } from "@/lib/saas-store";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!verifyStripeWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid or missing Stripe webhook signature." },
      { status: 401 }
    );
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        id?: string;
        amount_total?: number;
        amount_paid?: number;
        currency?: string;
        metadata?: { user_id?: string; plan_id?: PlanId };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const obj = event.data?.object;
  const userId = obj?.metadata?.user_id;
  const planId = obj?.metadata?.plan_id;
  if (!userId || !planId) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const user = await findUserById(userId);
  const plan = getPlan(planId);

  if (event.type === "checkout.session.completed" || event.type === "invoice.paid") {
    await applyVerifiedSubscriptionUpdate({
      userId,
      planId,
      provider: "stripe",
      status: "active",
      currentPeriodEnd: periodEnd,
      payment: {
        providerPaymentId: obj?.id || `str_${Date.now()}`,
        amount: ((obj?.amount_total ?? obj?.amount_paid ?? 0) as number) / 100,
        currency: (obj?.currency || "usd").toUpperCase(),
        status: "verified",
      },
    });
    if (user) void sendSubscriptionConfirmationEmail(user.email, plan.name);
  } else if (event.type === "invoice.payment_failed") {
    await applyVerifiedSubscriptionUpdate({
      userId,
      planId,
      provider: "stripe",
      status: "past_due",
    });
    if (user) void sendPaymentFailureEmail(user.email, plan.name);
  } else if (event.type === "customer.subscription.deleted") {
    await applyVerifiedSubscriptionUpdate({
      userId,
      planId: "free",
      provider: "stripe",
      status: "expired",
    });
  }

  return NextResponse.json({ received: true });
}
