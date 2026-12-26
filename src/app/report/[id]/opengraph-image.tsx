import { ImageResponse } from "next/og";
import { getReportById } from "@/lib/storage";
import { formatCurrency, formatPercent } from "@/lib/utils";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getReportById(id);

  const title = record ? record.title : "LLM Cost Optimization Report";
  const current = record ? formatCurrency(record.result.currentMonthlySpend) : "—";
  const optimized = record ? formatCurrency(record.result.optimizedMonthlySpend) : "—";
  const savings = record ? formatCurrency(record.result.monthlySavings) : "—";
  const pct = record ? formatPercent(record.result.savingsPct) : "0%";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1120",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              backgroundColor: "#1e5eff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: "24px",
            }}
          >
            CP
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            AI CostPilot · AI API Cost Optimization
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "22px", color: "#94a3b8" }}>{title}</div>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 800,
              color: "#10b981",
              letterSpacing: "-0.03em",
            }}
          >
            {`Save ${savings}/mo (${pct})`}
          </div>
          <div style={{ display: "flex", gap: "48px", marginTop: "8px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "20px", color: "#94a3b8" }}>Current spend</span>
              <span style={{ fontSize: "36px", fontWeight: 700 }}>{`${current}/mo`}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "20px", color: "#94a3b8" }}>Optimized spend</span>
              <span style={{ fontSize: "36px", fontWeight: 700, color: "#34d399" }}>
                {`${optimized}/mo`}
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#64748b",
            borderTop: "1px solid #1e293b",
            paddingTop: "24px",
          }}
        >
          <span>Deterministic, non-double-counted savings analysis</span>
          <span>PII-free public report</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
