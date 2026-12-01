"use client";

import * as React from "react";
import type { ChartSeries } from "@ai-experience/core";
import { cn } from "@ai-experience/primitives/utils";

export interface ChartProps {
  kind: "bar" | "line" | "area" | "pie";
  series: ChartSeries[];
  caption?: string;
  xLabel?: string;
  yLabel?: string;
  className?: string;
}

const COLORS = [
  "var(--c1, #6366f1)",
  "var(--c2, #10b981)",
  "var(--c3, #f59e0b)",
  "var(--c4, #ef4444)",
  "var(--c5, #0ea5e9)",
  "var(--c6, #a855f7)",
];

function toPoints(series: ChartSeries[]): { label: string; values: number[]; color?: string }[] {
  return series.map((entry) => ({
    label: entry.label,
    values: "data" in entry ? entry.data : [entry.value],
    color: entry.color,
  }));
}

/** Lightweight SVG charts: no chart runtime, works with any theme. */
export function Chart({ kind, series, caption, xLabel, yLabel, className }: ChartProps) {
  const normalized = toPoints(series);
  const max = Math.max(1, ...normalized.flatMap((entry) => entry.values));
  const width = 640;
  const height = 280;
  const padding = { top: 16, right: 16, bottom: 32, left: 40 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  if (kind === "pie") {
    const total =
      normalized.reduce((sum, entry) => sum + entry.values.reduce((a, b) => a + b, 0), 0) || 1;
    let angle = -Math.PI / 2;
    const radius = Math.min(innerW, innerH) / 2;
    return (
      <figure className={cn("my-4", className)}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={caption ?? "Pie chart"}
          className="mx-auto w-full max-w-[420px]"
        >
          {normalized.map((entry, index) => {
            const value = entry.values.reduce((a, b) => a + b, 0);
            const sweep = (value / total) * Math.PI * 2;
            const x1 = width / 2 + radius * Math.cos(angle);
            const y1 = height / 2 + radius * Math.sin(angle);
            const x2 = width / 2 + radius * Math.cos(angle + sweep);
            const y2 = height / 2 + radius * Math.sin(angle + sweep);
            const large = sweep > Math.PI ? 1 : 0;
            const path = `M${width / 2},${height / 2} L${x1},${y1} A${radius},${radius} 0 ${large} 1 ${x2},${y2} Z`;
            angle += sweep;
            return (
              <path
                key={entry.label}
                d={path}
                fill={entry.color ?? COLORS[index % COLORS.length]}
                opacity={0.9}
              />
            );
          })}
        </svg>
        <Legend series={normalized} />
        {caption ? (
          <figcaption className="mt-2 text-center text-ax-sm text-ax-muted">{caption}</figcaption>
        ) : null}
      </figure>
    );
  }

  const pointCount = Math.max(2, normalized[0]?.values.length ?? normalized.length);
  const stepX = innerW / Math.max(1, pointCount - 1);
  const y = (value: number) => padding.top + innerH - (value / max) * innerH;
  const bars = normalized.flatMap((entry) => entry.values);
  const barWidth = (innerW / Math.max(1, bars.length)) * 0.6;

  return (
    <figure className={cn("my-4", className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={caption ?? `${kind} chart`}
        className="w-full"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={padding.top + innerH * tick}
              y2={padding.top + innerH * tick}
              stroke="var(--ax-border)"
              strokeDasharray="3 4"
            />
            <text
              x={padding.left - 8}
              y={padding.top + innerH * tick + 4}
              textAnchor="end"
              fontSize="10"
              fill="var(--ax-fg-muted)"
            >
              {Math.round(max * (1 - tick))}
            </text>
          </g>
        ))}

        {kind === "bar"
          ? normalized.flatMap((entry, entryIndex) =>
              entry.values.map((value, index) => (
                <rect
                  key={`${entry.label}-${index}`}
                  x={
                    padding.left +
                    (entryIndex * entry.values.length + index) *
                      (innerW / Math.max(1, bars.length)) +
                    (innerW / Math.max(1, bars.length) - barWidth) / 2
                  }
                  y={y(value)}
                  width={barWidth}
                  height={padding.top + innerH - y(value)}
                  rx={4}
                  fill={entry.color ?? COLORS[entryIndex % COLORS.length]}
                />
              )),
            )
          : normalized.map((entry, entryIndex) => {
              const color = entry.color ?? COLORS[entryIndex % COLORS.length]!;
              const points = entry.values
                .map((value, index) => `${padding.left + index * stepX},${y(value)}`)
                .join(" ");
              if (kind === "area") {
                return (
                  <g key={entry.label}>
                    <polygon
                      points={`${padding.left},${padding.top + innerH} ${points} ${padding.left + (entry.values.length - 1) * stepX},${padding.top + innerH}`}
                      fill={color}
                      opacity={0.18}
                    />
                    <polyline points={points} fill="none" stroke={color} strokeWidth={2} />
                  </g>
                );
              }
              return (
                <polyline
                  key={entry.label}
                  points={points}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              );
            })}
      </svg>
      <Legend series={normalized} />
      {caption ? (
        <figcaption className="mt-2 text-center text-ax-sm text-ax-muted">{caption}</figcaption>
      ) : null}
      {xLabel || yLabel ? (
        <p className="mt-1 text-center text-[11px] text-ax-subtle">
          {[yLabel && `y: ${yLabel}`, xLabel && `x: ${xLabel}`].filter(Boolean).join(" · ")}
        </p>
      ) : null}
    </figure>
  );
}

function Legend({ series }: { series: { label: string; color?: string }[] }) {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-3">
      {series.map((entry, index) => (
        <span key={entry.label} className="flex items-center gap-1.5 text-[11px] text-ax-muted">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: entry.color ?? COLORS[index % COLORS.length] }}
          />
          {entry.label}
        </span>
      ))}
    </div>
  );
}
