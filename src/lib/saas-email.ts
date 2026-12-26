import { Resend } from "resend";

async function sendHtmlEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "RESEND_API_KEY not configured" };

  const from = process.env.RESEND_FROM_EMAIL || "AI CostPilot <notifications@aicostpilot.example>";
  const resend = new Resend(apiKey);
  try {
    await resend.emails.send({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    });
    return { sent: true };
  } catch (err: unknown) {
    console.error("[email] send failed:", err instanceof Error ? err.message : "unknown");
    return { sent: false, reason: "Email provider returned an error" };
  }
}

export async function sendWelcomeEmail(to: string, name: string) {
  return sendHtmlEmail({
    to,
    subject: "Welcome to AI CostPilot — AI API Cost Optimization Platform",
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#141413;">
      <h2>Welcome, ${escapeHtml(name)}</h2>
      <p>Your AI CostPilot account is ready. You can save optimization reports, import usage CSVs, and track monthly AI spend across workspaces.</p>
    </div>`,
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  return sendHtmlEmail({
    to,
    subject: "Reset your AI CostPilot password",
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#141413;">
      <h2>Password reset requested</h2>
      <p>Click below to set a new password (expires in 1 hour):</p>
      <p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#141413;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;">Reset Password</a></p>
      <p style="color:#5c5a55;font-size:13px;">If you did not request this, you can safely ignore this email.</p>
    </div>`,
  });
}

export async function sendBudgetAlertEmail(params: {
  to: string;
  alertName: string;
  thresholdPct: number;
  spendUsd: number;
  budgetUsd: number;
}) {
  return sendHtmlEmail({
    to: params.to,
    subject: `Budget Alert: ${params.alertName} crossed ${params.thresholdPct}%`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#141413;">
      <h2>Budget threshold reached</h2>
      <p><strong>${escapeHtml(params.alertName)}</strong> has crossed <strong>${params.thresholdPct}%</strong> of your monthly budget based on imported/tracked CSV usage.</p>
      <p>Current month spend: <strong>$${params.spendUsd.toFixed(2)}</strong> / $${params.budgetUsd.toFixed(2)}</p>
    </div>`,
  });
}

export async function sendSubscriptionConfirmationEmail(to: string, planName: string) {
  return sendHtmlEmail({
    to,
    subject: `AI CostPilot ${planName} subscription confirmed`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#141413;">
      <h2>You're now on ${escapeHtml(planName)}</h2>
      <p>Thank you for upgrading. Your new plan entitlements are active immediately.</p>
    </div>`,
  });
}

export async function sendPaymentFailureEmail(to: string, planName: string) {
  return sendHtmlEmail({
    to,
    subject: `Action needed: AI CostPilot ${planName} payment failed`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#141413;">
      <h2>Payment could not be verified</h2>
      <p>Your recent payment for the <strong>${escapeHtml(planName)}</strong> plan failed. Please update your payment method in Billing to avoid losing access to paid features.</p>
    </div>`,
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
