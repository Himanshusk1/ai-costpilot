import { describe, expect, it } from "vitest";
import { optimizePortfolio } from "@/lib/cost-engine";
import { serializePublicReport, type StoredReportRecord } from "@/lib/public-report";
import { checkRateLimit } from "@/lib/rate-limit";
import { SAMPLE_SCENARIOS } from "@/lib/sample-workloads";

describe("Public Report Privacy & API Safeguards", () => {
  it("strips email, companyName, jobRole, and monthlySpendBand from public reports", () => {
    const workloads = SAMPLE_SCENARIOS[0].workloads;
    const record: StoredReportRecord = {
      id: "abc123xyz0",
      title: "Sensitive Audit",
      createdAt: "2026-12-23T00:00:00.000Z",
      workloads,
      result: optimizePortfolio(workloads),
      includeCommittedCapacity: true,
      leadEmail: "founder@secret-company.com",
      companyName: "Secret Corp",
      jobRole: "CTO",
      monthlySpendBand: "10000_to_50000",
    };

    const serialized = serializePublicReport(record) as unknown as Record<string, unknown>;
    expect(serialized.leadEmail).toBeUndefined();
    expect(serialized.email).toBeUndefined();
    expect(serialized.companyName).toBeUndefined();
    expect(serialized.jobRole).toBeUndefined();
    expect(serialized.monthlySpendBand).toBeUndefined();
    expect(JSON.stringify(serialized)).not.toContain("founder@secret-company.com");
    expect(JSON.stringify(serialized)).not.toContain("Secret Corp");
    expect(serialized.id).toBe("abc123xyz0");
  });

  it("enforces IP rate limiting window", () => {
    const key = `test-ip-${Date.now()}`;
    const first = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    const second = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    const third = checkRateLimit(key, { limit: 2, windowMs: 60_000 });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });
});
