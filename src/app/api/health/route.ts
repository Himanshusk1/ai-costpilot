import { NextResponse } from "next/server";
import { getSpendCapStatus } from "@/lib/spend-cap";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    aiIntakeConfigured:
      Boolean(process.env.OPENAI_API_KEY) && process.env.AI_INTAKE_ENABLED !== "false",
    supabaseConfigured: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
    spendCap: getSpendCapStatus(),
  });
}
