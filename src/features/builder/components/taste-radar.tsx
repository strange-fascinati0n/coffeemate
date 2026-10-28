// Hand-rolled 4-axis taste radar; the shape animates via CSS clip-path.
import type { CSSProperties } from "react";
import { TASTE_AXES, type Taste } from "../taste";

/** Axis order: top, right, bottom, left. */
function point(axis: number, value: number): [number, number] {
  const r = (Math.max(4, value) / 100) * 50;
  const angles = [-90, 0, 90, 180];
  const a = (angles[axis]! * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
}

export function TasteRadar({
  taste,
  size = 200,
  labels = {},
}: {
  taste: Taste;
  size?: number;
  /** Optional axis label overrides, e.g. { boldness: "Bitterness" }. */
  labels?: Partial<Record<keyof Taste, string>>;
}) {
  const values = TASTE_AXES.map((a) => taste[a.key]);
  const label = (i: number) => labels[TASTE_AXES[i]!.key] ?? TASTE_AXES[i]!.label;
  const polygon = values
    .map((v, i) => point(i, v))
    .map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
    .join(", ");

  return (
    <figure className="mx-auto w-full" style={{ maxWidth: size + 120 }}>
      <div className="grid grid-cols-[auto_1fr_auto] grid-rows-[auto_1fr_auto] items-center gap-1 text-center text-[11px] leading-tight text-muted-foreground">
        <span />
        <span className="font-medium">
          {label(0)} <b className="text-foreground tabular-nums">{values[0]}</b>
        </span>
        <span />
        <span className="w-14 text-right font-medium">
          {label(3)} <b className="block text-foreground tabular-nums">{values[3]}</b>
        </span>
        <div className="relative mx-auto aspect-square w-full" style={{ maxWidth: size }}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
            {[25, 50, 75, 100].map((pct) => (
              <polygon
                key={pct}
                points={[0, 1, 2, 3].map((i) => point(i, pct).join(",")).join(" ")}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="0.6"
              />
            ))}
            <line
              x1="50"
              y1="0"
              x2="50"
              y2="100"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="0.6"
            />
            <line
              x1="0"
              y1="50"
              x2="100"
              y2="50"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="0.6"
            />
          </svg>
          <div
            className="absolute inset-0 bg-brand/55 transition-[clip-path] duration-500 ease-out"
            style={{ clipPath: `polygon(${polygon})` } as CSSProperties}
          />
        </div>
        <span className="w-14 text-left font-medium">
          {label(1)} <b className="block text-foreground tabular-nums">{values[1]}</b>
        </span>
        <span />
        <span className="font-medium">
          {label(2)} <b className="text-foreground tabular-nums">{values[2]}</b>
        </span>
        <span />
      </div>
      <figcaption className="sr-only">
        Taste: {TASTE_AXES.map((_, i) => `${label(i)} ${values[i]}`).join(", ")} out of 100.
      </figcaption>
    </figure>
  );
}
