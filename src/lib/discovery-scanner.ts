import { validateSafePublicUrl } from "./ssrf-guard";

export type EvidenceLevel =
  | "confirmed_public_signal"
  | "possible_integration"
  | "no_public_evidence";

export type ConfidenceLevel = "high" | "medium" | "low";

export interface DiscoveryFinding {
  id: string;
  service: string;
  category: "llm_provider" | "chatbot_platform" | "automation_platform" | "ai_support";
  evidenceLevel: EvidenceLevel;
  confidence: ConfidenceLevel;
  partyType: "first_party" | "third_party" | "unknown";
  detectionMethod: "html_scan" | "script_src_scan" | "js_bundle_header" | "endpoint_reference";
  evidence: string;
  explanation: string;
  detectedAt: string;
}

export interface FootprintReport {
  targetUrl: string;
  domain: string;
  scannedAt: string;
  isSampleDemo: boolean;
  pageTitle: string | null;
  scriptsInspected: number;
  findings: DiscoveryFinding[];
  missingInformation: string[];
  recommendedNextSteps: string[];
  limitationsNotice: string;
}

interface SignatureRule {
  id: string;
  service: string;
  category: DiscoveryFinding["category"];
  partyType: DiscoveryFinding["partyType"];
  confirmedRegex: RegExp;
  possibleRegex: RegExp;
  explanation: string;
}

const SIGNATURES: SignatureRule[] = [
  {
    id: "openai",
    service: "OpenAI",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /api\.openai\.com|openai\/v1|chatgpt\.com\/widget|cdn\.oaistatic\.com/i,
    possibleRegex: /\b(gpt-4o|gpt-4\.1|gpt-5|openai-sdk|chatgpt)\b/i,
    explanation:
      "Public API host or SDK reference spotted. A mention or client bundle reference does not prove active paid API spend.",
  },
  {
    id: "anthropic",
    service: "Anthropic (Claude)",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /api\.anthropic\.com|@anthropic-ai\/sdk/i,
    possibleRegex: /\b(claude-sonnet|claude-opus|claude-haiku|anthropic)\b/i,
    explanation:
      "Reference to Anthropic API endpoints or SDK detected in public markup/scripts. Cannot confirm volume or spend from public HTML.",
  },
  {
    id: "google_gemini",
    service: "Google Gemini",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /generativelanguage\.googleapis\.com|@google\/generative-ai/i,
    possibleRegex: /\b(gemini-2\.5|gemini-pro|gemini-flash|vertexai)\b/i,
    explanation:
      "Google Gemini / Vertex AI integration indicator found publicly. Active usage requires billing or CSV verification.",
  },
  {
    id: "azure_ai",
    service: "Microsoft Azure AI",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /\.openai\.azure\.com|cognitiveservices\.azure\.com/i,
    possibleRegex: /\b(azure openai|azure ai foundry)\b/i,
    explanation: "Azure AI endpoint pattern or reference detected in public resources.",
  },
  {
    id: "mistral",
    service: "Mistral AI",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /api\.mistral\.ai|@mistralai/i,
    possibleRegex: /\b(mistral-large|mistral-small|codestral|ministral)\b/i,
    explanation: "Mistral API host or model identifier referenced publicly.",
  },
  {
    id: "deepseek",
    service: "DeepSeek",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /api\.deepseek\.com/i,
    possibleRegex: /\b(deepseek-v[34]|deepseek-r1|deepseek-flash)\b/i,
    explanation: "DeepSeek API reference or model mention detected publicly.",
  },
  {
    id: "perplexity",
    service: "Perplexity AI",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /api\.perplexity\.ai/i,
    possibleRegex: /\b(perplexity\.ai|sonar-pro)\b/i,
    explanation: "Perplexity API reference detected in public assets.",
  },
  {
    id: "huggingface",
    service: "Hugging Face",
    category: "llm_provider",
    partyType: "third_party",
    confirmedRegex: /api-inference\.huggingface\.co|huggingface\.co\/models\//i,
    possibleRegex: /\b(huggingface|@huggingface\/inference)\b/i,
    explanation: "Hugging Face Inference endpoint or library reference detected.",
  },
  {
    id: "intercom_fin",
    service: "Intercom / Fin AI",
    category: "ai_support",
    partyType: "third_party",
    confirmedRegex: /widget\.intercom\.io|js\.intercomcdn\.com/i,
    possibleRegex: /\b(intercomSettings|fin ai)\b/i,
    explanation:
      "Intercom customer support widget detected publicly. May include paid Fin AI resolution add-ons.",
  },
  {
    id: "zendesk_ai",
    service: "Zendesk AI",
    category: "ai_support",
    partyType: "third_party",
    confirmedRegex: /static\.zdassets\.com|ekr\.zdassets\.com/i,
    possibleRegex: /\bzendesk\b/i,
    explanation: "Zendesk support widget found; AI agent usage cannot be confirmed externally.",
  },
  {
    id: "crisp_drift",
    service: "Crisp / Drift Chat",
    category: "chatbot_platform",
    partyType: "third_party",
    confirmedRegex: /client\.crisp\.chat|js\.driftt\.com/i,
    possibleRegex: /\b(\$crisp|drift\.load)\b/i,
    explanation: "Third-party chat widget detected (often includes optional AI reply features).",
  },
  {
    id: "automation_ai",
    service: "AI Automation / Agent Builders (Voiceflow / Botpress / Dify / n8n / Flowise)",
    category: "automation_platform",
    partyType: "third_party",
    confirmedRegex: /cdn\.voiceflow\.com|cdn\.botpress\.cloud|udify\.app|flowise/i,
    possibleRegex: /\b(voiceflow|botpress|langchain|langsmith|n8n\.io)\b/i,
    explanation:
      "Public widget or framework reference suggesting an AI chatbot or workflow automation platform.",
  },
];

const SCAN_TIMEOUT_MS = 8_000;
const MAX_RESPONSE_BYTES = 1_500_000; // 1.5 MB cap
const MAX_SCRIPTS_TO_INSPECT = 3;

async function fetchBoundedText(url: string): Promise<{ ok: boolean; text: string; contentType: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SCAN_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "AivantaFootprintScanner/1.0 (+https://aivanta.ai/security)",
        Accept: "text/html,application/javascript,text/javascript;q=0.9,*/*;q=0.1",
      },
    });

    // Reject redirects during low-level helper (caller validates redirects explicitly)
    if (res.status >= 300 && res.status < 400) {
      return { ok: false, text: res.headers.get("location") || "", contentType: "redirect" };
    }
    if (!res.ok) return { ok: false, text: "", contentType: "" };

    const reader = res.body?.getReader();
    if (!reader) return { ok: false, text: "", contentType: "" };

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) {
        chunks.push(value.subarray(0, value.byteLength - (total - MAX_RESPONSE_BYTES)));
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    const merged = Buffer.concat(chunks).toString("utf8");
    return {
      ok: true,
      text: merged,
      contentType: res.headers.get("content-type") || "",
    };
  } catch {
    return { ok: false, text: "", contentType: "" };
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeText(input: string, max = 140): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function analyzePublicCorpus(params: {
  html: string;
  scriptContents: Array<{ src: string; text: string }>;
  detectedAt?: string;
}): DiscoveryFinding[] {
  const detectedAt = params.detectedAt ?? new Date().toISOString();
  const htmlLower = params.html;
  const combinedScripts = params.scriptContents.map((s) => `${s.src}\n${s.text}`).join("\n");

  const findings: DiscoveryFinding[] = [];
  for (const rule of SIGNATURES) {
    const htmlConfirm = rule.confirmedRegex.exec(htmlLower);
    const scriptConfirm = rule.confirmedRegex.exec(combinedScripts);
    const htmlPossible = rule.possibleRegex.exec(htmlLower);
    const scriptPossible = rule.possibleRegex.exec(combinedScripts);

    if (htmlConfirm || scriptConfirm) {
      const match = (htmlConfirm || scriptConfirm)![0];
      findings.push({
        id: rule.id,
        service: rule.service,
        category: rule.category,
        evidenceLevel: "confirmed_public_signal",
        confidence: "high",
        partyType: rule.partyType,
        detectionMethod: scriptConfirm ? "js_bundle_header" : "html_scan",
        evidence: sanitizeText(`Matched public signal: "${match}"`),
        explanation: rule.explanation,
        detectedAt,
      });
    } else if (htmlPossible || scriptPossible) {
      const match = (htmlPossible || scriptPossible)![0];
      findings.push({
        id: rule.id,
        service: rule.service,
        category: rule.category,
        evidenceLevel: "possible_integration",
        confidence: "medium",
        partyType: rule.partyType,
        detectionMethod: scriptPossible ? "script_src_scan" : "html_scan",
        evidence: sanitizeText(`Matched keyword/reference: "${match}"`),
        explanation: `${rule.explanation} (Keyword mention alone does not confirm API usage.)`,
        detectedAt,
      });
    }
  }

  return findings;
}

export async function runWebsiteDiscoveryScan(rawUrl: string): Promise<
  | { ok: true; report: FootprintReport }
  | { ok: false; error: string }
> {
  let currentUrl = rawUrl;
  let finalUrlObj: URL | null = null;
  let html = "";

  // Follow up to 2 strictly SSRF-validated redirects
  for (let hop = 0; hop <= 2; hop++) {
    const guard = await validateSafePublicUrl(currentUrl);
    if (!guard.ok) return { ok: false, error: guard.reason };

    finalUrlObj = guard.url;
    const res = await fetchBoundedText(guard.url.toString());
    if (res.contentType === "redirect" && res.text) {
      try {
        currentUrl = new URL(res.text, guard.url).toString();
        continue;
      } catch {
        return { ok: false, error: "Invalid redirect target returned by website." };
      }
    }
    if (!res.ok) {
      return {
        ok: false,
        error: "Could not fetch the target website within timeout limits. Verify it is publicly reachable.",
      };
    }
    html = res.text;
    break;
  }

  if (!finalUrlObj || !html) {
    return { ok: false, error: "Too many redirects or empty response from target website." };
  }

  // Extract page title safely (never executes HTML)
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const pageTitle = titleMatch ? sanitizeText(titleMatch[1], 120) : null;

  // Extract up to 3 public <script src="..."> URLs and inspect them safely
  const scriptSrcMatches = Array.from(
    html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)
  )
    .map((m) => m[1])
    .slice(0, 12);

  const scriptContents: Array<{ src: string; text: string }> = [];
  for (const src of scriptSrcMatches) {
    if (scriptContents.length >= MAX_SCRIPTS_TO_INSPECT) break;
    let abs: string;
    try {
      abs = new URL(src, finalUrlObj).toString();
    } catch {
      continue;
    }
    const check = await validateSafePublicUrl(abs);
    if (!check.ok) continue;
    const scriptRes = await fetchBoundedText(check.url.toString());
    if (scriptRes.ok) {
      scriptContents.push({ src: abs, text: scriptRes.text.slice(0, 250_000) });
    }
  }

  const findings = analyzePublicCorpus({ html, scriptContents });
  const scannedAt = new Date().toISOString();

  return {
    ok: true,
    report: {
      targetUrl: finalUrlObj.toString(),
      domain: finalUrlObj.hostname,
      scannedAt,
      isSampleDemo: false,
      pageTitle,
      scriptsInspected: scriptContents.length,
      findings,
      missingInformation: [
        "Actual monthly API spend, request volumes, and token counts (cannot be inferred from public HTML).",
        "Server-side backend AI calls (e.g. Python/Node workers calling OpenAI or Anthropic behind an API).",
        "Internal employee subscriptions (ChatGPT Team, Claude Pro, Cursor, Copilot) without email or billing import.",
      ],
      recommendedNextSteps: [
        "Import an OpenAI, Anthropic, or generic billing CSV in Dashboard → CSV Imports for exact cost tracking.",
        "Model your primary production workloads in the free Aivanta Cost Optimizer to quantify non-double-counted savings.",
        "Connect authorized read-only billing email OAuth (when configured) to surface shadow AI subscriptions.",
      ],
      limitationsNotice:
        "Website scans only inspect publicly served HTML and up to 3 public script assets without executing JavaScript. Public references never prove active paid usage or exact spending.",
    },
  };
}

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
      "This is a clearly labelled sample demo report illustrating Aivanta's output structure.",
  };
}
