import crypto from "crypto";
import type { ProviderId } from "./types";

export const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_CSV_ROWS = 5_000;

export type CsvFormatHint = "auto" | "openai" | "anthropic" | "generic";

export interface ColumnMapping {
  date: string;
  provider?: string;
  model: string;
  inputTokens?: string;
  outputTokens?: string;
  requests?: string;
  costUsd: string;
}

export interface ParsedUsageRow {
  rowIndex: number;
  date: string; // YYYY-MM-DD
  provider: ProviderId;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  rowHash: string;
}

export interface CsvParseResult {
  headers: string[];
  detectedFormat: Exclude<CsvFormatHint, "auto">;
  suggestedMapping: ColumnMapping;
  previewRows: ParsedUsageRow[];
  allRows: ParsedUsageRow[];
  errors: string[];
  fileHash: string;
}

/**
 * Pure RFC-4180-compatible CSV line splitter (never uses eval or dynamic code).
 */
function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let field = "";
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, ""); // strip UTF-8 BOM
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const next = clean[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      currentRow.push(field.trim());
      field = "";
    } else if ((char === "\n" || (char === "\r" && next === "\n")) && !inQuotes) {
      if (char === "\r") i++;
      currentRow.push(field.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      field = "";
    } else if (char === "\r" && !inQuotes) {
      currentRow.push(field.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field.length > 0 || currentRow.length > 0) {
    currentRow.push(field.trim());
    if (currentRow.some((c) => c.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function findHeader(headers: string[], candidates: string[]): string | undefined {
  const lowerMap = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  for (const c of candidates) {
    const found = lowerMap.get(c.toLowerCase());
    if (found) return found;
  }
  return undefined;
}

export function detectCsvMapping(headers: string[]): {
  format: Exclude<CsvFormatHint, "auto">;
  mapping: ColumnMapping;
} {
  // OpenAI Usage / Cost CSV conventions
  const openaiModel = findHeader(headers, ["model", "model_id", "snapshot_id"]);
  const openaiDate = findHeader(headers, ["date", "timestamp", "aggregation_timestamp", "usage_date", "start_time"]);
  const openaiIn = findHeader(headers, ["input_tokens", "n_context_tokens_total", "prompt_tokens"]);
  const openaiOut = findHeader(headers, ["output_tokens", "n_generated_tokens_total", "completion_tokens"]);
  const openaiReqs = findHeader(headers, ["requests", "n_requests", "request_count", "num_requests"]);
  const openaiCost = findHeader(headers, ["cost_usd", "cost", "amount_usd", "total_cost", "spend_usd", "amount"]);
  const providerCol = findHeader(headers, ["provider", "vendor", "service"]);

  let format: Exclude<CsvFormatHint, "auto"> = "generic";
  if (findHeader(headers, ["n_context_tokens_total", "snapshot_id", "n_generated_tokens_total"])) {
    format = "openai";
  } else if (findHeader(headers, ["input_tokens", "output_tokens"]) && !providerCol && headers.some((h) => h.toLowerCase().includes("claude"))) {
    format = "anthropic";
  } else if (providerCol) {
    format = "generic";
  }

  return {
    format,
    mapping: {
      date: openaiDate || headers[0] || "",
      provider: providerCol,
      model: openaiModel || headers[1] || headers[0] || "",
      inputTokens: openaiIn,
      outputTokens: openaiOut,
      requests: openaiReqs,
      costUsd: openaiCost || "",
    },
  };
}

function normalizeProvider(raw: string | undefined, model: string): ProviderId {
  const combined = `${raw || ""} ${model}`.toLowerCase();
  if (combined.includes("anthropic") || combined.includes("claude")) return "anthropic";
  if (combined.includes("google") || combined.includes("gemini")) return "google";
  if (combined.includes("mistral") || combined.includes("codestral") || combined.includes("ministral")) return "mistral";
  if (combined.includes("deepseek")) return "deepseek";
  if (combined.includes("groq") || combined.includes("together") || combined.includes("llama") || combined.includes("oss")) return "open_weight";
  return "openai";
}

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  // Support unix timestamp seconds
  if (/^\d{10}$/.test(trimmed)) {
    const d = new Date(Number(trimmed) * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return null;
}

function parseNumberSafe(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,\s]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
}

export function computeFileHash(content: string): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

export function parseUsageCsv(
  content: string,
  customMapping?: Partial<ColumnMapping>
): CsvParseResult {
  const fileHash = computeFileHash(content);
  const errors: string[] = [];

  if (Buffer.byteLength(content, "utf8") > MAX_CSV_BYTES) {
    return {
      headers: [],
      detectedFormat: "generic",
      suggestedMapping: { date: "", model: "", costUsd: "" },
      previewRows: [],
      allRows: [],
      errors: [`CSV file exceeds the maximum allowed size (${MAX_CSV_BYTES / 1024 / 1024} MB).`],
      fileHash,
    };
  }

  const matrix = parseCsvLines(content);
  if (matrix.length < 2) {
    return {
      headers: matrix[0] ?? [],
      detectedFormat: "generic",
      suggestedMapping: { date: "", model: "", costUsd: "" },
      previewRows: [],
      allRows: [],
      errors: ["CSV must contain a header row and at least one data row."],
      fileHash,
    };
  }

  const headers = matrix[0];
  const { format, mapping: detected } = detectCsvMapping(headers);
  const mapping: ColumnMapping = {
    date: customMapping?.date ?? detected.date,
    provider: customMapping?.provider ?? detected.provider,
    model: customMapping?.model ?? detected.model,
    inputTokens: customMapping?.inputTokens ?? detected.inputTokens,
    outputTokens: customMapping?.outputTokens ?? detected.outputTokens,
    requests: customMapping?.requests ?? detected.requests,
    costUsd: customMapping?.costUsd ?? detected.costUsd,
  };

  const idxOf = (col?: string) => (col ? headers.indexOf(col) : -1);
  const dateIdx = idxOf(mapping.date);
  const providerIdx = idxOf(mapping.provider);
  const modelIdx = idxOf(mapping.model);
  const inIdx = idxOf(mapping.inputTokens);
  const outIdx = idxOf(mapping.outputTokens);
  const reqIdx = idxOf(mapping.requests);
  const costIdx = idxOf(mapping.costUsd);

  if (dateIdx < 0) errors.push("Could not map a date column.");
  if (modelIdx < 0) errors.push("Could not map a model column.");
  if (costIdx < 0) errors.push("Could not map a cost_usd / cost column.");

  if (errors.length > 0) {
    return {
      headers,
      detectedFormat: format,
      suggestedMapping: mapping,
      previewRows: [],
      allRows: [],
      errors,
      fileHash,
    };
  }

  const dataRows = matrix.slice(1, MAX_CSV_ROWS + 1);
  if (matrix.length - 1 > MAX_CSV_ROWS) {
    errors.push(`File truncated to first ${MAX_CSV_ROWS} rows for safety.`);
  }

  const allRows: ParsedUsageRow[] = [];
  dataRows.forEach((cols, i) => {
    const rowNum = i + 2;
    const rawDate = cols[dateIdx] ?? "";
    const date = normalizeDate(rawDate);
    if (!date) {
      errors.push(`Row ${rowNum}: invalid date "${rawDate}".`);
      return;
    }

    const model = (cols[modelIdx] ?? "").trim();
    if (!model) {
      errors.push(`Row ${rowNum}: missing model name.`);
      return;
    }

    const costUsd = parseNumberSafe(cols[costIdx]);
    if (Number.isNaN(costUsd)) {
      errors.push(`Row ${rowNum}: invalid cost value "${cols[costIdx]}".`);
      return;
    }

    const inputTokens = inIdx >= 0 ? parseNumberSafe(cols[inIdx]) : 0;
    const outputTokens = outIdx >= 0 ? parseNumberSafe(cols[outIdx]) : 0;
    const requests = reqIdx >= 0 ? parseNumberSafe(cols[reqIdx]) : 0;

    if (Number.isNaN(inputTokens) || Number.isNaN(outputTokens) || Number.isNaN(requests)) {
      errors.push(`Row ${rowNum}: invalid numeric token or request value.`);
      return;
    }

    const provider = normalizeProvider(
      providerIdx >= 0 ? cols[providerIdx] : undefined,
      model
    );

    const rowHash = crypto
      .createHash("sha256")
      .update(`${date}|${provider}|${model}|${requests}|${inputTokens}|${outputTokens}|${costUsd}`)
      .digest("hex");

    allRows.push({
      rowIndex: rowNum,
      date,
      provider,
      model: model.slice(0, 120),
      requests,
      inputTokens,
      outputTokens,
      costUsd,
      rowHash,
    });
  });

  return {
    headers,
    detectedFormat: format,
    suggestedMapping: mapping,
    previewRows: allRows.slice(0, 15),
    allRows,
    errors: errors.slice(0, 25),
    fileHash,
  };
}
