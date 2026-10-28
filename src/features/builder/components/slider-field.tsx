// Range slider with a numeric readout and tap-to-type field.
"use client";

import { Lock } from "lucide-react";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: number;
  step: number;
  /** Hard maximum for the ingredient. */
  max: number;
  /** Lower ceiling right now (cup capacity, syrup total). */
  limit?: number;
  unit: string;
  onChange: (value: number) => void;
  hint?: ReactNode;
  readout?: string;
  locked?: string | null;
  disabled?: boolean;
  /** Group one slider drag into one undo entry. */
  onGestureStart?: () => void;
  onGestureEnd?: () => void;
};

export function snap(value: number, step: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.round(value / step) * step));
}

export function SliderField({
  label,
  value,
  step,
  max,
  limit,
  unit,
  onChange,
  hint,
  readout,
  locked,
  disabled = false,
  onGestureStart,
  onGestureEnd,
}: Props) {
  const id = useId();
  const ceiling = Math.max(value, Math.min(max, limit ?? max));
  const [draft, setDraft] = useState<string | null>(null);
  const fill = max > 0 ? (value / max) * 100 : 0;

  if (locked) {
    return (
      <div className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-muted/50 px-3 text-sm text-muted-foreground">
        <span className="font-medium">{label}</span>
        <span className="flex items-center gap-1.5">
          <Lock className="size-4" aria-hidden />
          {locked}
        </span>
      </div>
    );
  }

  function commit(text: string) {
    setDraft(null);
    onChange(snap(Number(text), step, ceiling));
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          {readout ? <span className="text-xs text-muted-foreground">{readout}</span> : null}
          <input
            aria-label={`${label} amount`}
            inputMode="numeric"
            pattern="[0-9]*"
            disabled={disabled}
            className="h-9 w-16 rounded-lg border bg-background px-2 text-right text-base tabular-nums disabled:opacity-50"
            value={draft ?? String(value)}
            onFocus={(e) => {
              setDraft(String(value));
              e.currentTarget.select();
            }}
            onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ""))}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          <span className="w-8 text-xs text-muted-foreground">{unit}</span>
        </div>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        disabled={disabled}
        onPointerDown={onGestureStart}
        onPointerUp={onGestureEnd}
        onPointerCancel={onGestureEnd}
        onBlur={onGestureEnd}
        min={0}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value} ${unit}`}
        style={{ "--fill": `${fill}%` } as CSSProperties}
        onChange={(e) => onChange(snap(Number(e.target.value), step, ceiling))}
      />
      {hint ? <p className={cn("text-xs text-muted-foreground")}>{hint}</p> : null}
    </div>
  );
}
