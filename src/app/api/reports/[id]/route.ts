import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { serializePublicReport } from "@/lib/public-report";
import { getOwnedReportMeta } from "@/lib/saas-store";
import { getReportById } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const meta = getOwnedReportMeta(id);
  if (meta && !meta.isPublic) {
    const session = await getSessionFromCookies();
    if (!session || session.userId !== meta.ownerUserId) {
      return NextResponse.json(
        { error: "This report has been revoked or set to private." },
        { status: 403 }
      );
    }
  }

  const record = await getReportById(id);

  if (!record) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  return NextResponse.json(serializePublicReport(record));
}
