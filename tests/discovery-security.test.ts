import { describe, expect, it } from "vitest";
import { analyzePublicCorpus } from "@/lib/discovery-scanner";
import { calculateAiHealthScore } from "@/lib/health-score";
import { decryptToken, encryptToken } from "@/lib/oauth-adapters";
import { isPrivateOrBlockedIp, validateUrlSyntax } from "@/lib/ssrf-guard";

describe("SSRF Protection Guard", () => {
  it("blocks localhost, loopback, RFC1918 private IPs, IPv6 loopback, and cloud metadata endpoints", () => {
    expect(isPrivateOrBlockedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrBlockedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrBlockedIp("172.16.4.2")).toBe(true);
    expect(isPrivateOrBlockedIp("192.168.1.10")).toBe(true);
    expect(isPrivateOrBlockedIp("169.254.169.254")).toBe(true); // AWS/Azure/GCP metadata
    expect(isPrivateOrBlockedIp("::1")).toBe(true);
    expect(isPrivateOrBlockedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateOrBlockedIp("8.8.8.8")).toBe(false);
  });

  it("blocks unsafe URL schemes and internal hostnames", () => {
    expect(validateUrlSyntax("http://localhost:3000").ok).toBe(false);
    expect(validateUrlSyntax("http://169.254.169.254/latest/meta-data/").ok).toBe(false);
    expect(validateUrlSyntax("file:///etc/passwd").ok).toBe(false);
    expect(validateUrlSyntax("http://metadata.google.internal").ok).toBe(false);
    expect(validateUrlSyntax("https://user:pass@example.com").ok).toBe(false);
    expect(validateUrlSyntax("https://example.com").ok).toBe(true);
  });
});

describe("Website Discovery Signal Analyzer", () => {
  it("distinguishes confirmed public signals from possible keyword integrations", () => {
    const html = `
      <script src="https://widget.intercom.io/widget/abc"></script>
      <p>Built with gpt-4o support.</p>
    `;
    const findings = analyzePublicCorpus({ html, scriptContents: [] });
    const intercom = findings.find((f) => f.id === "intercom_fin");
    const openai = findings.find((f) => f.id === "openai");

    expect(intercom?.evidenceLevel).toBe("confirmed_public_signal");
    expect(intercom?.confidence).toBe("high");
    expect(openai?.evidenceLevel).toBe("possible_integration");
    expect(openai?.confidence).toBe("medium");
  });
});

describe("OAuth Token Encryption (AES-256-GCM)", () => {
  it("round-trips encrypted tokens and rejects tampered ciphertext", () => {
    const secret = "test-encryption-secret-for-aivanta";
    const encrypted = encryptToken("ya29.super-secret-oauth-token", secret);
    expect(encrypted).not.toContain("super-secret-oauth-token");
    expect(decryptToken(encrypted, secret)).toBe("ya29.super-secret-oauth-token");
    expect(decryptToken(`${encrypted}x`, secret)).toBeNull();
  });
});

describe("Transparent AI Health Score", () => {
  it("calculates deterministic score strictly from observable factors", () => {
    const strong = calculateAiHealthScore({
      hasImportedUsage: true,
      hasSavedReport: true,
      hasEnabledBudgetAlert: true,
      currentMonthSpendUsd: 1000,
      modelledSavingsMonthlyUsd: 100,
    });
    expect(strong.score).toBe(100);
    expect(strong.grade).toBe("Strong");

    const empty = calculateAiHealthScore({
      hasImportedUsage: false,
      hasSavedReport: false,
      hasEnabledBudgetAlert: false,
      currentMonthSpendUsd: 0,
      modelledSavingsMonthlyUsd: 0,
    });
    expect(empty.score).toBe(10);
    expect(empty.grade).toBe("Needs Attention");
  });
});
