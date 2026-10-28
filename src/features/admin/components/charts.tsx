// Hand-rolled CSS charts: stat tiles, bar lists and column charts.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ChartCard({
  title,
  empty,
  children,
  className,
}: {
  title: string;
  empty: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("glass min-w-0 rounded-3xl border p-4", className)} aria-label={title}>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {empty ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No data yet</p>
      ) : (
        children
      )}
    </section>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="glass min-w-0 rounded-3xl border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      {/* Shrinks on phones and wraps rather than cutting a peso amount off. */}
      <p className="text-lg leading-tight font-semibold tracking-tight [overflow-wrap:anywhere] tabular-nums sm:text-2xl">
        {value}
      </p>
      {hint ? <p className="truncate text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/** Horizontal bars, longest first; `display` formats the number on the right. */
export function BarList({
  rows,
  display = (v) => String(v),
}: {
  rows: { label: string; value: number; sub?: string }[];
  display?: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">
              {r.label}
              {r.sub ? <span className="ml-1 text-xs text-muted-foreground">{r.sub}</span> : null}
            </span>
            <span className="shrink-0 font-medium tabular-nums">{display(r.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-chart-1"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Vertical columns with a few x-axis labels. */
export function Columns({
  points,
  labelEvery = 1,
  height = 140,
}: {
  points: { label: string; value: number }[];
  labelEvery?: number;
  height?: number;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div>
      <div
        className="flex items-end gap-[2px]"
        style={{ height }}
        role="img"
        aria-label={points.map((p) => `${p.label}: ${p.value}`).join(", ")}
      >
        {points.map((p) => (
          <div
            key={p.label}
            className="flex h-full min-w-0 flex-1 flex-col justify-end"
            title={`${p.label}: ${p.value}`}
          >
            <div
              className={cn("w-full rounded-t-sm", p.value ? "bg-chart-1" : "bg-muted")}
              style={{ height: `${Math.max(p.value ? 4 : 2, (p.value / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-muted-foreground">
        {points.map((p, i) => (
          <span
            key={p.label}
            className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap"
          >
            {i % labelEvery === 0 ? p.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Two-or-more-way split shown as one stacked bar with a legend. */
export function SplitBar({ parts }: { parts: { label: string; value: number }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const colors = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];
  return (
    <div className="space-y-2">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted">
        {parts.map((p, i) => (
          <div
            key={p.label}
            className={colors[i % colors.length]}
            style={{ width: `${total ? (p.value / total) * 100 : 0}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", colors[i % colors.length])} aria-hidden />
            {p.label}{" "}
            <b className="tabular-nums">{total ? Math.round((p.value / total) * 100) : 0}%</b>
            <span className="text-muted-foreground tabular-nums">({p.value})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
