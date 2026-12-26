import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth";
import { getPlan } from "@/lib/plans";
import { findUserById, getUserSubscription } from "@/lib/saas-store";
import { DashboardShell } from "@/components/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/auth/login?next=/dashboard");
  }

  const user = await findUserById(session.userId);
  if (!user) {
    // Session cookie refers to a deleted user or restarted in-memory dev store
    redirect("/auth/login?next=/dashboard&reason=session_expired");
  }

  const { effectivePlan } = await getUserSubscription(user.id);
  const plan = getPlan(effectivePlan);

  return (
    <DashboardShell
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
        planName: plan.name,
        planId: plan.id,
      }}
    >
      {children}
    </DashboardShell>
  );
}
