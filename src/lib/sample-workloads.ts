import type { WorkloadLine } from "./types";

export interface SampleScenario {
  id: string;
  label: string;
  description: string;
  workloads: WorkloadLine[];
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "saas-support",
    label: "Demo: Growth SaaS Support Team",
    description:
      "Customer support chatbot on GPT-4o plus nightly ticket classification on Claude Sonnet (triggers >$1,000/mo savings).",
    workloads: [
      {
        id: "demo-chat",
        name: "Customer Support Chatbot",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 120_000,
        avgInputTokens: 1_800,
        avgOutputTokens: 350,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 60,
        batchEligiblePct: 0,
        smartRoutingPct: 45,
      },
      {
        id: "demo-tickets",
        name: "Nightly Ticket Classification",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 250_000,
        avgInputTokens: 900,
        avgOutputTokens: 120,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 40,
        batchEligiblePct: 90,
        smartRoutingPct: 0,
      },
      {
        id: "demo-rag",
        name: "Internal Docs RAG Assistant",
        provider: "google",
        modelId: "gemini-2.5-pro",
        requestsPerMonth: 60_000,
        avgInputTokens: 3_500,
        avgOutputTokens: 450,
        taskType: "rag",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 50,
        batchEligiblePct: 10,
        smartRoutingPct: 30,
      },
    ],
  },
  {
    id: "code-agent",
    label: "Demo: Engineering Code & Agent Stack",
    description:
      "High-volume PR review, code generation, and multi-step triage agents across Anthropic and OpenAI.",
    workloads: [
      {
        id: "demo-code",
        name: "PR Review & Code Generation",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 45_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 800,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 55,
        batchEligiblePct: 20,
        smartRoutingPct: 25,
      },
      {
        id: "demo-agent",
        name: "Multi-step Operations Agent",
        provider: "openai",
        modelId: "gpt-4.1",
        requestsPerMonth: 80_000,
        avgInputTokens: 2_200,
        avgOutputTokens: 500,
        taskType: "agentic",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 65,
        batchEligiblePct: 0,
        smartRoutingPct: 35,
      },
    ],
  },
  {
    id: "already-efficient",
    label: "Demo: Already-Optimized Lean Stack",
    description:
      "Small indie app already on GPT-5 nano & Flash-Lite — demonstrates our honest low-savings path.",
    workloads: [
      {
        id: "demo-lean",
        name: "Lightweight Tagging Pipeline",
        provider: "openai",
        modelId: "gpt-5-nano",
        requestsPerMonth: 50_000,
        avgInputTokens: 300,
        avgOutputTokens: 40,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
        smartRoutingPct: 0,
      },
    ],
  },
];

export function createEmptyWorkloadLine(index = 1): WorkloadLine {
  return {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: `Workload ${index}`,
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 30,
    batchEligiblePct: 0,
    smartRoutingPct: 30,
  };
}
