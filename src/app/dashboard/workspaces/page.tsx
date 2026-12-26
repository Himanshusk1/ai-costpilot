"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/fields";

interface Workspace {
  id: string;
  name: string;
  isClientWorkspace: boolean;
  clientName: string | null;
}

export default function DashboardWorkspacesPage() {
  const [workspaces, setWorkspaces] = React.useState<Workspace[]>([]);
  const [planName, setPlanName] = React.useState("Free");
  const [maxWorkspaces, setMaxWorkspaces] = React.useState(1);
  const [name, setName] = React.useState("");
  const [isClient, setIsClient] = React.useState(false);
  const [clientName, setClientName] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/workspaces");
    if (res.ok) {
      const json = await res.json();
      setWorkspaces(json.workspaces ?? []);
      setPlanName(json.plan?.name ?? "Free");
      setMaxWorkspaces(json.plan?.maxWorkspaces ?? 1);
    }
  }, []);

  React.useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        isClientWorkspace: isClient,
        clientName: clientName || undefined,
        hideInternalNotes: isClient,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Could not create workspace.");
      return;
    }
    setName("");
    setClientName("");
    setMsg("Workspace created.");
    await load();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/workspaces?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">Workspaces</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Organize spending by product or client. Your {planName} plan includes up to{" "}
          {maxWorkspaces === -1 ? "unlimited" : maxWorkspaces} workspace(s).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create workspace</CardTitle>
          <CardDescription>
            Client workspaces with white-label options require the Agency plan (₹2,999/mo).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <Label htmlFor="ws-name">Workspace name</Label>
              <Input
                id="ws-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Production SaaS"
              />
            </div>
            <label className="inline-flex h-10 items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={isClient}
                onChange={(e) => setIsClient(e.target.checked)}
              />
              Client workspace
            </label>
            {isClient && (
              <div className="min-w-[180px] space-y-1.5">
                <Label htmlFor="ws-client">Client name</Label>
                <Input
                  id="ws-client"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Acme Client"
                />
              </div>
            )}
            <Button type="submit" variant="accent">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create
            </Button>
          </form>
          {msg && <p className="mt-3 text-xs text-muted-foreground">{msg}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active workspaces</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border text-sm">
          {workspaces.map((ws) => (
            <div key={ws.id} className="flex items-center justify-between py-3">
              <div>
                <span className="font-medium">{ws.name}</span>
                {ws.isClientWorkspace && (
                  <Badge variant="info" className="ml-2">
                    Client{ws.clientName ? `: ${ws.clientName}` : ""}
                  </Badge>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                disabled={workspaces.length <= 1}
                onClick={() => handleDelete(ws.id)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
