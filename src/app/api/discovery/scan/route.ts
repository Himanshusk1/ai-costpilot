import { NextResponse } from "next/server";
import { z } from "zod";
import { runWebsiteDiscoveryScan } from "@/lib/discovery-scanner";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const scanSchema = z.object({
  url: z.string().trim().min(3, "Please enter a valid website URL.").max(500),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`discovery-scan:${ip}`, {
    limit: 12,
    windowMs: 60 * 60 * 1000, // 12 scans / hour / IP
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached for website scans. Please wait before scanning again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = scanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid website URL." },
      { status: 400 }
    );
  }

  const outcome = await runWebsiteDiscoveryScan(parsed.data.url);
  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: 400 });
  }

  return NextResponse.json({ report: outcome.report });
}
