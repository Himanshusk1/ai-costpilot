import { NextResponse } from "next/server";
import { getSessionFromCookies, SESSION_COOKIE_NAME } from "@/lib/auth";
import { deleteUserAccountAndData } from "@/lib/saas-store";

export async function DELETE() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await deleteUserAccountAndData(session.userId);
  const res = NextResponse.json({ deleted: true });
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
