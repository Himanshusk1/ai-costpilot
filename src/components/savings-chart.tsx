"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface SavingsChartProps {
  leverSavings: {
    modelDowngrade: number;
    promptCaching: number;
    batchPricing: number;
    smartRouting: number;
    committedCapacity?: number;
  };
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
}

export function SavingsChart({
  leverSavings,
  currentMonthlySpend,
  optimizedMonthlySpend,
}: SavingsChartProps) {
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const leverData = [
    { name: "Model downgrade", value: leverSavings.modelDowngrade, color: "#0d6e4e" },
    { name: "Prompt caching", value: leverSavings.promptCaching, color: "#334155" },
    { name: "Batch pricing", value: leverSavings.batchPricing, color: "#4f6f8f" },
    { name: "Smart routing", value: leverSavings.smartRouting, color: "#a16207" },
    ...(leverSavings.committedCapacity && leverSavings.committedCapacity > 0
      ? [
          {
            name: "Committed (20%)",
            value: leverSavings.committedCapacity,
            color: "#78716c",
          },
        ]
      : []),
  ];

  const comparisonData = [
    { name: "Current spend", value: currentMonthlySpend, color: "#78716c" },
    { name: "Optimized spend", value: optimizedMonthlySpend, color: "#0d6e4e" },
  ];

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-[260px] animate-pulse rounded-lg bg-muted" />
        <div className="h-[260px] animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div>
        <h4 className="mb-3 text-sm font-medium text-foreground">
          Monthly savings contribution by lever
        </h4>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData} margin={{ top: 8, right: 12, left: 4, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="opacity-10" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "currentColor" }}
                className="text-muted-foreground"
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis
                tickFormatter={(v) => formatCurrency(Number(v), { compact: true })}
                tick={{ fontSize: 11, fill: "currentColor" }}
                className="text-muted-foreground"
                width={64}
              />
              <Tooltip
                formatter={(value) => [formatCurrency(Number(value)), "Monthly savings"]}
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {leverData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-medium text-foreground">
          Current vs. optimized monthly spend
        </h4>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonData}
              margin={{ top: 8, right: 16, left: 4, bottom: 24 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="opacity-10" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "currentColor" }}
                className="text-muted-foreground"
              />
              <YAxis
                tickFormatter={(v) => formatCurrency(Number(v), { compact: true })}
                tick={{ fontSize: 11, fill: "currentColor" }}
                className="text-muted-foreground"
                width={64}
              />
              <Tooltip
                formatter={(value) => [formatCurrency(Number(value)), "Monthly spend"]}
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={84}>
                {comparisonData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
