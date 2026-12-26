import { z } from "zod";

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "open_weight",
]);

export const taskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "code_generation",
  "rag",
  "agentic",
]);

export const qualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1, "Workload name is required").max(120),
  provider: providerIdSchema,
  modelId: z.string().trim().min(1, "Model is required").max(80),
  requestsPerMonth: z.coerce
    .number()
    .finite()
    .min(0, "Requests cannot be negative")
    .max(10_000_000_000, "Requests value is unrealistically high"),
  avgInputTokens: z.coerce
    .number()
    .finite()
    .min(0, "Input tokens cannot be negative")
    .max(2_000_000, "Average input tokens cannot exceed 2M"),
  avgOutputTokens: z.coerce
    .number()
    .finite()
    .min(0, "Output tokens cannot be negative")
    .max(200_000, "Average output tokens cannot exceed 200K"),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.coerce.number().finite().min(0).max(100),
  batchEligiblePct: z.coerce.number().finite().min(0).max(100),
  smartRoutingPct: z.coerce.number().finite().min(0).max(100).default(0),
  inferredFields: z.array(z.string()).optional(),
});

export const workloadsArraySchema = z
  .array(workloadLineSchema)
  .min(1, "Add at least one workload line")
  .max(25, "Maximum 25 workload lines per report");

// ── AI Plain-English Intake Schemas ──────────────────────────────────────────

export const MAX_INTAKE_LENGTH = 2_000;

export const aiIntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your AI workload in at least 10 characters.")
    .max(MAX_INTAKE_LENGTH, `Description must be ${MAX_INTAKE_LENGTH} characters or fewer.`),
});

export const aiExtractedWorkloadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  provider: providerIdSchema,
  modelId: z.string().trim().min(1).max(80),
  requestsPerMonth: z.number().finite().nonnegative().max(10_000_000_000),
  avgInputTokens: z.number().finite().nonnegative().max(2_000_000),
  avgOutputTokens: z.number().finite().nonnegative().max(200_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchEligiblePct: z.number().finite().min(0).max(100),
  smartRoutingPct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string().max(40)).max(12),
});

export const aiIntakeOutputSchema = z.object({
  workloads: z.array(aiExtractedWorkloadSchema).min(1).max(10),
  summaryNote: z.string().trim().max(400),
});

export type AIExtractedWorkload = z.infer<typeof aiExtractedWorkloadSchema>;
export type AIIntakeOutput = z.infer<typeof aiIntakeOutputSchema>;

// ── Lead / Report Save / Price Alerts Schemas ────────────────────────────────

export const spendBandSchema = z.enum([
  "under_500",
  "500_to_2500",
  "2500_to_10000",
  "10000_to_50000",
  "over_50000",
]);

export const saveReportRequestSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  jobRole: z.string().trim().max(120).optional().or(z.literal("")),
  monthlySpendBand: spendBandSchema.optional().or(z.literal("")),
  workloads: workloadsArraySchema,
  includeCommittedCapacity: z.boolean().optional().default(true),
  /** Simple honeypot field for abuse protection */
  website: z.string().max(0).optional().or(z.literal("")),
});

export const priceAlertRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  provider: providerIdSchema.optional().or(z.literal("")),
  modelId: z.string().trim().max(80).optional().or(z.literal("")),
  targetSavingsPct: z.coerce.number().finite().min(5).max(90).default(20),
  website: z.string().max(0).optional().or(z.literal("")),
});

export const SPEND_BAND_LABELS: Record<z.infer<typeof spendBandSchema>, string> = {
  under_500: "Under $500 / mo",
  "500_to_2500": "$500 – $2,500 / mo",
  "2500_to_10000": "$2,500 – $10,000 / mo",
  "10000_to_50000": "$10,000 – $50,000 / mo",
  over_50000: "Over $50,000 / mo",
};
