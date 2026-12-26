import { Resend } from "resend";
import { formatCurrency, formatPercent } from "./utils";

export interface SendReportEmailParams {
  to: string;
  reportUrl: string;
  reportTitle: string;
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  savingsPct: number;
}

export async function sendSavedReportEmail(
  params: SendReportEmailParams
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL || "AI CostPilot <reports@aicostpilot.example>";
  const resend = new Resend(apiKey);

  try {
    await resend.emails.send({
      from,
      to: [params.to],
      subject: `Your LLM Cost Report: Save ${formatCurrency(params.monthlySavings)}/mo (${formatPercent(params.savingsPct)})`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a; line-height: 1.5;">
          <h2 style="margin-bottom: 8px;">Your AI CostPilot Optimization Report</h2>
          <p style="color: #475569; margin-top: 0;">${escapeHtml(params.reportTitle)}</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Current monthly spend:</strong> ${formatCurrency(params.currentMonthlySpend)}</p>
            <p style="margin: 4px 0;"><strong>Optimized monthly spend:</strong> ${formatCurrency(params.optimizedMonthlySpend)}</p>
            <p style="margin: 8px 0 0; font-size: 18px; color: #059669;"><strong>Estimated savings: ${formatCurrency(params.monthlySavings)}/mo (${formatPercent(params.savingsPct)})</strong></p>
          </div>
          <p>
            <a href="${escapeHtml(params.reportUrl)}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
              View &amp; Share Report
            </a>
          </p>
          <p style="color: #64748b; font-size: 13px; margin-top: 24px;">
            Note: Your email and company details are kept private and are never displayed on the public shareable report URL.
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err: unknown) {
    console.error("[email] resend failed:", err instanceof Error ? err.message : "unknown");
    return { sent: false, reason: "Email provider returned an error" };
  }
}

export async function sendPriceAlertConfirmationEmail(to: string): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false };
  const from = process.env.RESEND_FROM_EMAIL || "AI CostPilot <alerts@aicostpilot.example>";
  const resend = new Resend(apiKey);
  try {
    await resend.emails.send({
      from,
      to: [to],
      subject: "Subscribed to AI CostPilot LLM price-drop alerts",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
          <h2>You're on the price-drop alert list</h2>
          <p>We'll notify you when major LLM providers cut token prices, launch cheaper frontier-equivalent models, or expand prompt caching and batch discounts.</p>
          <p style="color: #64748b; font-size: 13px;">If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch {
    return { sent: false };
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
