import Decimal from "decimal.js";

/**
 * Hard daily spending cap for the server-side OpenAI intake key.
 * Defaults to $5.00/day, configurable via AI_DAILY_SPEND_CAP_USD.
 */
interface DailyLedger {
  dateKey: string;
  spentUsd: Decimal;
  requestCount: number;
}

let ledger: DailyLedger = {
  dateKey: getTodayKey(),
  spentUsd: new Decimal(0),
  requestCount: 0,
};

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getCapUsd(): Decimal {
  const raw = process.env.AI_DAILY_SPEND_CAP_USD;
  if (!raw) return new Decimal(5);
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return new Decimal(5);
  return new Decimal(parsed);
}

function ensureCurrentDay() {
  const today = getTodayKey();
  if (ledger.dateKey !== today) {
    ledger = {
      dateKey: today,
      spentUsd: new Decimal(0),
      requestCount: 0,
    };
  }
}

export function canAffordAiRequest(estimatedMaxCostUsd = 0.02): {
  allowed: boolean;
  spentUsd: number;
  capUsd: number;
  remainingUsd: number;
} {
  ensureCurrentDay();
  const cap = getCapUsd();
  const remaining = Decimal.max(0, cap.minus(ledger.spentUsd));
  const allowed = ledger.spentUsd.plus(estimatedMaxCostUsd).lte(cap);
  return {
    allowed,
    spentUsd: ledger.spentUsd.toDecimalPlaces(4).toNumber(),
    capUsd: cap.toNumber(),
    remainingUsd: remaining.toDecimalPlaces(4).toNumber(),
  };
}

export function recordAiSpend(actualCostUsd: number): void {
  ensureCurrentDay();
  if (!Number.isFinite(actualCostUsd) || actualCostUsd < 0) return;
  ledger.spentUsd = ledger.spentUsd.plus(new Decimal(actualCostUsd));
  ledger.requestCount += 1;
}

export function estimateIntakeCallCostUsd(
  inputTokens: number,
  outputTokens: number,
  model = "gpt-4.1-mini"
): number {
  // Conservative rates matching catalogue ($0.40/1M in, $1.60/1M out for gpt-4.1-mini)
  const rates: Record<string, { in: number; out: number }> = {
    "gpt-4.1-mini": { in: 0.4, out: 1.6 },
    "gpt-4o-mini": { in: 0.15, out: 0.6 },
    "gpt-4.1-nano": { in: 0.1, out: 0.4 },
    "gpt-4.1": { in: 2.0, out: 8.0 },
  };
  const rate = rates[model] ?? rates["gpt-4.1-mini"];
  return new Decimal(inputTokens)
    .div(1_000_000)
    .mul(rate.in)
    .plus(new Decimal(outputTokens).div(1_000_000).mul(rate.out))
    .toNumber();
}

export function getSpendCapStatus() {
  ensureCurrentDay();
  const cap = getCapUsd();
  return {
    dateKey: ledger.dateKey,
    spentUsd: ledger.spentUsd.toDecimalPlaces(4).toNumber(),
    capUsd: cap.toNumber(),
    requestCount: ledger.requestCount,
  };
}
