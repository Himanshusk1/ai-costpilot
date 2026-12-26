import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createResetToken,
  hashPassword,
  hashResetToken,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendPasswordResetEmail } from "@/lib/saas-email";
import {
  consumePasswordResetToken,
  findUserByEmail,
  savePasswordResetToken,
  updateUserPassword,
} from "@/lib/saas-store";

const requestResetSchema = z.object({
  action: z.literal("request"),
  email: z.string().trim().email(),
});

const confirmResetSchema = z.object({
  action: z.literal("confirm"),
  token: z.string().min(10),
  newPassword: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reset:${ip}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many reset requests." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const reqParsed = requestResetSchema.safeParse(body);
  if (reqParsed.success) {
    const user = await findUserByEmail(reqParsed.data.email);
    if (user) {
      const { token, hash, expiresAt } = createResetToken();
      await savePasswordResetToken({ tokenHash: hash, userId: user.id, expiresAt });
      const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
      const resetUrl = `${base}/auth/reset?token=${encodeURIComponent(token)}`;
      await sendPasswordResetEmail(user.email, resetUrl);
    }
    // Always return generic message to avoid email enumeration
    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a reset link has been queued (requires RESEND_API_KEY for delivery).",
    });
  }

  const confirmParsed = confirmResetSchema.safeParse(body);
  if (confirmParsed.success) {
    const userId = await consumePasswordResetToken(hashResetToken(confirmParsed.data.token));
    if (!userId) {
      return NextResponse.json(
        { error: "Reset token is invalid or expired." },
        { status: 400 }
      );
    }
    await updateUserPassword(userId, hashPassword(confirmParsed.data.newPassword));
    return NextResponse.json({ ok: true, message: "Password updated. You can sign in now." });
  }

  return NextResponse.json({ error: "Invalid reset payload." }, { status: 400 });
}
