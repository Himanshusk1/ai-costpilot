"use client";

import * as React from "react";
import { Loader2, Upload } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/fields";

interface WorkspaceOption {
  id: string;
  name: string;
}

interface ImportHistoryItem {
  id: string;
  fileName: string;
  detectedFormat: string;
  rowCount: number;
  totalCostUsd: number;
  createdAt: string;
}

interface PreviewState {
  detectedFormat: string;
  totalValidRows: number;
  totalCostUsd: number;
  errors: string[];
  previewRows: Array<{
    date: string;
    provider: string;
    model: string;
    requests: number;
    costUsd: number;
  }>;
}

export default function DashboardImportsPage() {
  const [workspaces, setWorkspaces] = React.useState<WorkspaceOption[]>([]);
  const [imports, setImports] = React.useState<ImportHistoryItem[]>([]);
  const [selectedWs, setSelectedWs] = React.useState("");
  const [fileName, setFileName] = React.useState("sample-usage.csv");
  const [csvText, setCsvText] = React.useState("");
  const [preview, setPreview] = React.useState<PreviewState | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = React.useCallback(async () => {
    const [wsRes, impRes] = await Promise.all([
      fetch("/api/workspaces"),
      fetch("/api/imports"),
    ]);
    if (wsRes.ok) {
      const wsJson = await wsRes.json();
      setWorkspaces(wsJson.workspaces ?? []);
      if (!selectedWs && wsJson.workspaces?.[0]?.id) {
        setSelectedWs(wsJson.workspaces[0].id);
      }
    }
    if (impRes.ok) {
      const impJson = await impRes.json();
      setImports(impJson.imports ?? []);
    }
  }, [selectedWs]);

  React.useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setMsg({ type: "err", text: "Maximum CSV file size is 2 MB." });
      return;
    }
    setFileName(file.name);
    setCsvText(await file.text());
    setPreview(null);
    setMsg(null);
  }

  async function runAction(mode: "preview" | "commit") {
    if (!csvText.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          fileName,
          csvContent: csvText,
          workspaceId: selectedWs || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: json.error || "Import failed." });
        return;
      }
      if (mode === "preview") {
        setPreview(json);
        setMsg({
          type: "ok",
          text: `Detected ${json.detectedFormat} format · ${json.totalValidRows} valid rows (${formatCurrency(json.totalCostUsd)}).`,
        });
      } else {
        setMsg({
          type: "ok",
          text: `Imported ${json.import.rowCount} rows (${formatCurrency(json.import.totalCostUsd)}). Triggered alerts: ${json.triggeredAlerts}.`,
        });
        setPreview(null);
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">CSV Imports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload OpenAI, Anthropic, or generic billing CSV files (max 2 MB, SHA-256 duplicate
          protection, never executed).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload usage file</CardTitle>
          <CardDescription>
            Preview and verify parsed rows before committing them to your spending dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="imp-ws">Workspace</Label>
              <Select
                id="imp-ws"
                value={selectedWs}
                onChange={(e) => setSelectedWs(e.target.value)}
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="imp-file">CSV file</Label>
              <Input id="imp-file" type="file" accept=".csv,text/csv" onChange={onFileChange} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFileName("sample-usage.csv");
                setCsvText(
                  "date,provider,model,requests,input_tokens,output_tokens,cost_usd\n2026-12-01,openai,gpt-4o,12000,14400000,3600000,72.00\n2026-12-08,anthropic,claude-sonnet-5-5,8000,12000000,2400000,48.00\n2026-12-15,google,gemini-2.5-flash,30000,30000000,6000000,24.00"
                );
                setPreview(null);
                setMsg({ type: "ok", text: "Sample CSV loaded. Click Preview & Validate." });
              }}
            >
              Load sample CSV
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !csvText}
              onClick={() => runAction("preview")}
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Preview &amp; Validate
            </Button>
            <Button
              type="button"
              variant="accent"
              disabled={busy || !preview || preview.totalValidRows === 0}
              onClick={() => runAction("commit")}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Commit Import
            </Button>
          </div>

          {msg && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                msg.type === "err"
                  ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                  : "border-border bg-muted/40 text-foreground"
              }`}
            >
              {msg.text}
            </div>
          )}

          {preview && preview.previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Provider</th>
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2 text-right">Requests</th>
                    <th className="px-3 py-2 text-right">Cost USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono">
                  {preview.previewRows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2">{r.date}</td>
                      <td className="px-3 py-2">{r.provider}</td>
                      <td className="px-3 py-2">{r.model}</td>
                      <td className="px-3 py-2 text-right">{formatNumber(r.requests)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(r.costUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import history</CardTitle>
        </CardHeader>
        <CardContent>
          {imports.length === 0 ? (
            <p className="text-xs text-muted-foreground">No CSV files imported yet.</p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {imports.map((imp) => (
                <div key={imp.id} className="flex justify-between py-2.5">
                  <div>
                    <span className="font-medium">{imp.fileName}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {imp.rowCount} rows · {imp.detectedFormat}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(imp.totalCostUsd)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
