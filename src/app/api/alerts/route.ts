import { NextResponse } from "next/server";
import { sendPriceAlertConfirmationEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { priceAlertRequestSchema } from "@/lib/schemas";
import { savePriceAlert } from "@/lib/storage";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`alerts:${ip}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many alert signups from this IP. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = priceAlertRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check your email and filter options." },
      { status: 400 }
    );
  }

  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ error: "Request rejected." }, { status: 400 });
  }

  try {
    const { id, persistence } = await savePriceAlert({
      email: parsed.data.email,
      provider: parsed.data.provider || undefined,
      modelId: parsed.data.modelId || undefined,
      targetSavingsPct: parsed.data.targetSavingsPct,
    });

    const emailStatus = await sendPriceAlertConfirmationEmail(parsed.data.email);

    return NextResponse.json(
      {
        id,
        subscribed: true,
        emailSent: emailStatus.sent,
        persistence,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("[api/alerts] error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Could not save your alert subscription right now." },
      { status: 500 }
    );
  }
}
