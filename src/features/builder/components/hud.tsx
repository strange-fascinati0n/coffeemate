// HUD: price, macros and taste as floating cards, or a phone pill.
"use client";

import { ChevronUp } from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { Macros } from "../nutrition";
import type { Taste } from "../taste";
import { MacroPanel } from "./macro-panel";
import { TasteRadar } from "./taste-radar";

const RADAR_LABELS = { boldness: "Bitterness" } as const;

export function HudCards({
  price,
  macros,
  taste,
}: {
  price: number | null;
  macros: Macros | null;
  taste: Taste;
}) {
  return (
    <div className="space-y-2">
      <div className="glass rounded-2xl border p-3">
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {formatMoney(price ?? 0)}
        </p>
        <p className="text-[11px] text-muted-foreground">incl. 12% VAT</p>
      </div>
      {macros ? (
        <div className="glass rounded-2xl border p-1">
          <MacroPanel macros={macros} />
        </div>
      ) : null}
      <div className="glass rounded-2xl border p-2">
        <TasteRadar taste={taste} size={150} labels={RADAR_LABELS} />
      </div>
    </div>
  );
}

export function HudSheetBody({
  price,
  macros,
  taste,
}: {
  price: number | null;
  macros: Macros | null;
  taste: Taste;
}) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">
          {formatMoney(price ?? 0)}
        </p>
        <p className="text-xs text-muted-foreground">incl. 12% VAT</p>
      </div>
      {macros ? <MacroPanel macros={macros} /> : null}
      <TasteRadar taste={taste} labels={RADAR_LABELS} />
    </div>
  );
}

export function HudPill({
  price,
  macros,
  onOpen,
}: {
  price: number | null;
  macros: Macros | null;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border bg-card-solid/80 px-3 text-xs whitespace-nowrap shadow-sm"
      aria-label="Show price, nutrition and taste"
    >
      <span className="text-muted-foreground tabular-nums">
        {macros ? `${macros.kcal} kcal` : "0 kcal"}
      </span>
      <span className="font-semibold tabular-nums">{formatMoney(price ?? 0)}</span>
      <ChevronUp className="size-3.5" aria-hidden />
    </button>
  );
}
