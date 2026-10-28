// Tap-to-layer tile with +/− stepper for foams and toppings.
"use client";

import { Lock, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: number;
  step: number;
  max: number;
  unit: "g" | "dash";
  priceLabel: string;
  premium?: string | null;
  locked?: string | null;
  onChange: (value: number) => void;
};

export function LayerTile({
  label,
  value,
  step,
  max,
  unit,
  priceLabel,
  premium,
  locked,
  onChange,
}: Props) {
  const unitText = unit === "dash" ? (value === 1 ? "dash" : "dashes") : "g";
  const active = value > 0;

  if (locked) {
    return (
      <div className="flex min-h-24 flex-col justify-between rounded-2xl border border-dashed bg-muted/40 p-3 text-muted-foreground">
        <span className="text-sm font-medium">{label}</span>
        <span className="flex items-center gap-1.5 text-xs">
          <Lock className="size-4" aria-hidden />
          {locked}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-24 flex-col justify-between gap-2 rounded-2xl border p-3 transition-colors",
        active ? "border-primary/60 bg-primary/10" : "bg-card-solid/60",
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm leading-tight font-medium">{label}</span>
          {premium ? (
            <span className="rounded-full bg-gold/20 px-1.5 py-0.5 text-[10px] font-semibold text-gold-ink">
              Premium
            </span>
          ) : null}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {priceLabel}
          {premium ? ` · ${premium}` : ""}
        </p>
      </div>
      <div className="flex items-center justify-between gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 rounded-full"
          disabled={value <= 0}
          aria-label={`Less ${label}`}
          onClick={() => onChange(Math.max(0, value - step))}
        >
          <Minus aria-hidden />
        </Button>
        <span
          className="min-w-14 text-center text-sm font-semibold tabular-nums"
          aria-live="polite"
        >
          {value} {unitText}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 rounded-full"
          disabled={value >= max}
          aria-label={`More ${label}`}
          onClick={() => onChange(Math.min(max, value + step))}
        >
          <Plus aria-hidden />
        </Button>
      </div>
    </div>
  );
}
