import crypto from "crypto";
import { getPlan, type PlanId } from "./plans";

export type BillingProvider = "razorpay" | "stripe";

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
): boolean {
  if (!webhookSecret || !signatureHeader) return false;
  try {
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(signatureHeader, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
): boolean {
  if (!webhookSecret || !signatureHeader) return false;
  // Stripe-Signature format: t=timestamp,v1=hexSignature
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const sig = parts.v1;
  if (!timestamp || !sig) return false;

  try {
    const signedPayload = `${timestamp}.${rawBody}`;
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(signedPayload)
      .digest("hex");
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(sig, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function createCheckoutSession(params: {
  provider: BillingProvider;
  planId: Exclude<PlanId, "free">;
  userId: string;
  userEmail: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<
  | { configured: false; message: string }
  | { configured: true; checkoutUrl?: string; providerOrderId: string; amount: number; currency: string }
> {
  const plan = getPlan(params.planId);

  if (params.provider === "razorpay") {
    if (!isRazorpayConfigured()) {
      return {
        configured: false,
        message:
          "Razorpay payment credentials are not configured on this server (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET). The free calculator and account features remain fully available.",
      };
    }

    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");

    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: plan.monthlyPriceInr * 100, // paise
        currency: "INR",
        receipt: `ml_${params.userId.slice(0, 8)}_${Date.now()}`,
        notes: {
          user_id: params.userId,
          plan_id: params.planId,
          email: params.userEmail,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Razorpay order creation failed (${res.status})`);
    }
    const order = (await res.json()) as { id: string; amount: number; currency: string };
    return {
      configured: true,
      providerOrderId: order.id,
      amount: order.amount / 100,
      currency: order.currency,
    };
  }

  // Stripe
  if (!isStripeConfigured()) {
    return {
      configured: false,
      message:
        "Stripe payment credentials are not configured on this server (STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET). The free calculator and account features remain fully available.",
    };
  }

  const body = new URLSearchParams({
    mode: "subscription",
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    customer_email: params.userEmail,
    "metadata[user_id]": params.userId,
    "metadata[plan_id]": params.planId,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(plan.monthlyPriceUsd * 100),
    "line_items[0][price_data][recurring][interval]": "month",
    "line_items[0][price_data][product_data][name]": `AI CostPilot ${plan.name} Plan`,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`Stripe checkout session creation failed (${res.status})`);
  }

  const session = (await res.json()) as { id: string; url: string };
  return {
    configured: true,
    checkoutUrl: session.url,
    providerOrderId: session.id,
    amount: plan.monthlyPriceUsd,
    currency: "USD",
  };
}
