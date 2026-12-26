import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth";
import { findUserById } from "@/lib/saas-store";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/auth/login?next=/admin");
  }

  const user = await findUserById(session.userId);
  if (!user || user.role !== "admin") {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
