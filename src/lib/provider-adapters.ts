export interface ProviderAdapterInfo {
  id: "openai" | "anthropic" | "google" | "azure_openai";
  name: string;
  usageApiSupported: boolean;
  csvImportSupported: boolean;
  status: "ready_for_credentials" | "csv_recommended";
  setupNote: string;
  docsUrl: string;
}

export const PROVIDER_ADAPTER_REGISTRY: ProviderAdapterInfo[] = [
  {
    id: "openai",
    name: "OpenAI",
    usageApiSupported: true,
    csvImportSupported: true,
    status: "ready_for_credentials",
    setupNote:
      "Connect an Organization Admin read-only Usage API key (server-side encrypted) or upload OpenAI usage CSV exports without keys.",
    docsUrl: "https://platform.openai.com/docs/api-reference/usage",
  },
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    usageApiSupported: true,
    csvImportSupported: true,
    status: "ready_for_credentials",
    setupNote:
      "Anthropic Admin Usage/Cost reports can be imported via CSV today or wired via Admin API keys once configured.",
    docsUrl: "https://docs.anthropic.com/en/api/overview",
  },
  {
    id: "google",
    name: "Google Gemini",
    usageApiSupported: false,
    csvImportSupported: true,
    status: "csv_recommended",
    setupNote:
      "Export GCP Cloud Billing CSV for Gemini API / Vertex AI and import directly into AI CostPilot with zero API keys.",
    docsUrl: "https://ai.google.dev/gemini-api/docs/billing",
  },
  {
    id: "azure_openai",
    name: "Azure OpenAI",
    usageApiSupported: false,
    csvImportSupported: true,
    status: "csv_recommended",
    setupNote:
      "Import Azure Cost Management CSV exports mapped to your AI CostPilot workspace.",
    docsUrl: "https://learn.microsoft.com/en-us/azure/cost-management-billing/",
  },
];
