import { NextResponse } from "next/server";
import { extractWorkloadsFromText } from "@/lib/ai-intake";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { aiIntakeRequestSchema } from "@/lib/schemas";
import { getSpendCapStatus } from "@/lib/spend-cap";

const MAX_BODY_BYTES = 16_000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`intake:${ip}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000, // 10 AI extractions / hour / IP
  });

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded for AI intake. Please wait or enter workloads manually.",
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request payload is too large.", code: "PAYLOAD_TOO_LARGE" },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload is too large.", code: "PAYLOAD_TOO_LARGE" },
        { status: 413 }
      );
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  const parsed = aiIntakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid workload description.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const extraction = await extractWorkloadsFromText(parsed.data.description);
  if (!extraction.ok) {
    const status =
      extraction.code === "DISABLED"
        ? 503
        : extraction.code === "CAP_REACHED"
          ? 429
          : extraction.code === "TIMEOUT"
            ? 504
            : 502;
    return NextResponse.json(
      {
        error: extraction.message,
        code: extraction.code,
        fallbackToManual: true,
      },
      { status }
    );
  }

  return NextResponse.json({
    workloads: extraction.data.workloads,
    summaryNote: extraction.data.summaryNote,
    modelUsed: extraction.modelUsed,
    spendCap: getSpendCapStatus(),
  });
}
