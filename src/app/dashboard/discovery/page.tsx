import { DiscoveryConsole } from "@/components/discovery-console";

export default function DashboardDiscoveryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">AI Discovery</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Scan authorized websites, inspect OAuth email adapter status, and connect provider
          usage exports.
        </p>
      </div>
      <DiscoveryConsole />
    </div>
  );
}
