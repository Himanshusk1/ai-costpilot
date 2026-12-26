import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionFromCookies } from "@/lib/auth";
import { createCheckoutSession } from "@/lib/billing";
import { getUserSubscription, listUserPayments } from "@/lib/saas-store";

const checkoutSchema = z.object({
  planId: z.enum(["starter", "pro", "agency"]),
  provider: z.enum(["razorpay", "stripe"]).default("razorpay"),
});

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ record, effectivePlan }, payments] = await Promise.all([
    getUserSubscription(session.userId),
    listUserPayments(session.userId),
  ]);

  return NextResponse.json({
    subscription: record,
    effectivePlan,
    payments,
    providersConfigured: {
      razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
    },
  });
}

export async function POST(request: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in before upgrading your plan." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  try {
    const result = await createCheckoutSession({
      provider: parsed.data.provider,
      planId: parsed.data.planId,
      userId: session.userId,
      userEmail: session.email,
      // IMPORTANT: Never mark a user paid from this redirect URL — only verified webhooks activate plans.
      successUrl: `${base}/dashboard/billing?status=pending_verification`,
      cancelUrl: `${base}/dashboard/billing?status=cancelled`,
    });

    if (!result.configured) {
      return NextResponse.json(
        {
          configured: false,
          code: "PAYMENT_NOT_CONFIGURED",
          error: result.message,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    console.error("[billing/checkout]", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Could not initialize checkout session." },
      { status: 502 }
    );
  }
}
