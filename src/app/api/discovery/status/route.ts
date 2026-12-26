import { NextResponse } from "next/server";
import { getEmailAdapterStatuses } from "@/lib/oauth-adapters";
import { PROVIDER_ADAPTER_REGISTRY } from "@/lib/provider-adapters";

export async function GET() {
  return NextResponse.json({
    emailAdapters: getEmailAdapterStatuses(),
    providerAdapters: PROVIDER_ADAPTER_REGISTRY,
  });
}
