import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { findUserById, getAdminOverview } from "@/lib/saas-store";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Strictly enforce admin role server-side (never rely on UI hiding)
  const user = await findUserById(session.userId);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden — admin access required." }, { status: 403 });
  }

  const overview = await getAdminOverview();
  return NextResponse.json(overview);
}
