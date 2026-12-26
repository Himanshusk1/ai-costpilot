import type { FootprintReport } from "./discovery-scanner";

export function getSampleFootprintReport(): FootprintReport {
  return {
    targetUrl: "https://sample-saas.example",
    domain: "sample-saas.example",
    scannedAt: "2026-12-23T00:00:00.000Z",
    isSampleDemo: true,
    pageTitle: "Sample SaaS (Illustrative Demo Footprint)",
    scriptsInspected: 3,
    findings: [
      {
        id: "intercom_fin",
        service: "Intercom / Fin AI",
        category: "ai_support",
        evidenceLevel: "confirmed_public_signal",
        confidence: "high",
        partyType: "third_party",
        detectionMethod: "html_scan",
        evidence: 'Matched public signal: "widget.intercom.io"',
        explanation:
          "Sample illustrative detection showing how third-party AI support widgets appear in a footprint report.",
        detectedAt: "2026-12-23T00:00:00.000Z",
      },
      {
        id: "openai",
        service: "OpenAI",
        category: "llm_provider",
        evidenceLevel: "possible_integration",
        confidence: "medium",
        partyType: "third_party",
        detectionMethod: "js_bundle_header",
        evidence: 'Matched keyword/reference: "gpt-4o"',
        explanation:
          "Sample illustrative detection. A keyword mention does not prove active paid API spend.",
        detectedAt: "2026-12-23T00:00:00.000Z",
      },
    ],
    missingInformation: [
      "Actual monthly spend and token volumes (never inferred from website scans).",
      "Backend server-side LLM API integrations.",
    ],
    recommendedNextSteps: [
      "Scan your own public website URL above to generate a live footprint report.",
      "Upload a billing CSV to replace estimates with verified actual spend.",
    ],
    limitationsNotice:
      "This is a clearly labelled sample demo report illustrating AI CostPilot's output structure.",
  };
}
