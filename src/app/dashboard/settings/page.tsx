"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardSettingsPage() {
  const router = useRouter();
  const [user, setUser] = React.useState<{ name: string; email: string; role: string } | null>(
    null
  );

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => {});
  }, []);

  async function handleDelete() {
    const ok = window.confirm(
      "Permanently delete your account, workspaces, CSV imports, alerts, and saved report links?"
    );
    if (!ok) return;
    const res = await fetch("/api/auth/account", { method: "DELETE" });
    if (res.ok) {
      router.replace("/");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile and data deletion controls.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div>
            <span className="text-muted-foreground">Name: </span>
            <strong className="text-foreground">{user?.name ?? "—"}</strong>
          </div>
          <div>
            <span className="text-muted-foreground">Email: </span>
            <strong className="text-foreground">{user?.email ?? "—"}</strong>
          </div>
          <div>
            <span className="text-muted-foreground">Role: </span>
            <span className="font-mono text-xs">{user?.role ?? "user"}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-red-200 dark:border-red-900/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Delete account &amp; data
          </CardTitle>
          <CardDescription>
            This permanently removes your account, workspaces, imported CSV rows, budget
            alerts, and saved report ownership records.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={handleDelete}>
            Permanently delete my account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
