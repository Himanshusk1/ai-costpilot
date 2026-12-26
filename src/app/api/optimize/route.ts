import { NextResponse } from "next/server";
import { z } from "zod";
import { optimizePortfolio } from "@/lib/cost-engine";
import { workloadsArraySchema } from "@/lib/schemas";

const optimizeBodySchema = z.object({
  workloads: workloadsArraySchema,
  includeCommittedCapacity: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = optimizeBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid workload input.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const result = optimizePortfolio(parsed.data.workloads, {
    includeCommittedCapacity: parsed.data.includeCommittedCapacity,
  });

  return NextResponse.json(result);
}
