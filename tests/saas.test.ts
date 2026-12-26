import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import {
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
} from "@/lib/billing";
import { computeFileHash, parseUsageCsv } from "@/lib/csv-import";
import { hasFeature, resolveEffectivePlan } from "@/lib/plans";

describe("SaaS Plans & Entitlements", () => {
  it("enforces feature gates strictly from central plan catalogue", () => {
    expect(hasFeature("free", "basic_calculator")).toBe(true);
    expect(hasFeature("free", "budget_alerts")).toBe(false);
    expect(hasFeature("starter", "budget_alerts")).toBe(true);
    expect(hasFeature("starter", "client_workspaces")).toBe(false);
    expect(hasFeature("pro", "multiple_workspaces")).toBe(true);
    expect(hasFeature("agency", "white_label_reports")).toBe(true);
  });

  it("downgrades expired or failed subscriptions to free", () => {
    const pastDate = new Date(Date.now() - 86_400_000).toISOString();
    const futureDate = new Date(Date.now() + 86_400_000 * 10).toISOString();

    expect(
      resolveEffectivePlan({ planId: "pro", status: "active", currentPeriodEnd: pastDate })
    ).toBe("free");
    expect(
      resolveEffectivePlan({ planId: "pro", status: "past_due", currentPeriodEnd: futureDate })
    ).toBe("free");
    expect(
      resolveEffectivePlan({ planId: "pro", status: "cancelled", currentPeriodEnd: futureDate })
    ).toBe("pro");
    expect(
      resolveEffectivePlan({ planId: "agency", status: "active", currentPeriodEnd: futureDate })
    ).toBe("agency");
  });
});

describe("Authentication & Session Security", () => {
  it("hashes and verifies passwords with scrypt timing-safe check", () => {
    const hash = hashPassword("StrongPass123!");
    expect(hash).not.toContain("StrongPass123!");
    expect(verifyPassword("StrongPass123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);
  });

  it("signs session tokens and rejects tampered payloads", () => {
    const token = signSessionToken({
      userId: "usr_abc",
      email: "owner@example.com",
      role: "user",
    });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("usr_abc");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });
});

describe("CSV Usage Import Engine", () => {
  it("parses valid generic usage CSV rows and computes deterministic SHA-256 hash", () => {
    const csv = [
      "date,provider,model,requests,input_tokens,output_tokens,cost_usd",
      "2026-12-01,openai,gpt-4o,1000,1000000,250000,5.00",
      "2026-12-02,anthropic,claude-sonnet-5-5,500,500000,100000,2.00",
    ].join("\n");

    const parsed = parseUsageCsv(csv);
    expect(parsed.allRows.length).toBe(2);
    expect(parsed.errors.length).toBe(0);
    expect(parsed.allRows[0].provider).toBe("openai");
    expect(parsed.allRows[1].provider).toBe("anthropic");
    expect(parsed.fileHash).toBe(computeFileHash(csv));
  });

  it("reports validation errors on bad dates or missing cost column", () => {
    const badCsv = "date,model\n2026-12-01,gpt-4o";
    const parsed = parseUsageCsv(badCsv);
    expect(parsed.allRows.length).toBe(0);
    expect(parsed.errors.length).toBeGreaterThan(0);

    const badDate = "date,model,cost_usd\nnot-a-date,gpt-4o,10.00";
    const parsedDate = parseUsageCsv(badDate);
    expect(parsedDate.allRows.length).toBe(0);
    expect(parsedDate.errors[0]).toContain("invalid date");
  });
});

describe("Billing Webhook Signature Verification", () => {
  it("verifies valid Razorpay HMAC-SHA256 signatures and rejects invalid ones", () => {
    const secret = "rzp_test_secret_123";
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyRazorpayWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(body, "deadbeef", secret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(body, null, secret)).toBe(false);
  });

  it("verifies valid Stripe webhook signatures and rejects tampered bodies", () => {
    const secret = "whsec_test_456";
    const body = JSON.stringify({ type: "checkout.session.completed" });
    const ts = "1735000000";
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${ts}.${body}`)
      .digest("hex");

    expect(verifyStripeWebhookSignature(body, `t=${ts},v1=${sig}`, secret)).toBe(true);
    expect(verifyStripeWebhookSignature(`${body} `, `t=${ts},v1=${sig}`, secret)).toBe(false);
  });
});
