// Barista Lab: one precise slider per ingredient, station rules.
"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  CONCENTRATE_META,
  DAIRY_KEYS,
  FOAM_KEYS,
  getPreset,
  SHOT_ML,
  SYRUP_KEYS,
  SYRUP_TOTAL_MAX,
  syrupTotalMl,
  TOPPING_KEYS,
  type Recipe,
} from "../catalog";
import { lockLabel, rateLabel } from "../labels";
import {
  CONCENTRATE_RATE,
  DAIRY_RATE,
  FOAM_RATE,
  SYRUP_RATE,
  TOPPING_RATE,
  WATER_RATE,
} from "../pricing-config";
import { addOnsLocked, ceilingFor, itemAmount, itemMeta, type StationItem } from "../station";
import { SliderField } from "./slider-field";

type Props = {
  recipe: Recipe | null;
  level: number;
  setAmount: (item: StationItem, value: number) => void;
  onGestureStart: () => void;
  onGestureEnd: () => void;
  onGoToStation: () => void;
  hud: ReactNode;
};

function rateFor(item: StationItem, recipe: Recipe): number {
  const preset = getPreset(recipe.baseId)!;
  switch (item.group) {
    case "water":
      return WATER_RATE;
    case "concentrate":
      return CONCENTRATE_RATE[preset.concentrate];
    case "dairy":
      return DAIRY_RATE[item.key];
    case "syrup":
      return SYRUP_RATE[item.key];
    case "foam":
      return FOAM_RATE[item.key];
    case "topping":
      return TOPPING_RATE[item.key];
  }
}

export function Lab({
  recipe,
  level,
  setAmount,
  onGestureStart,
  onGestureEnd,
  onGoToStation,
  hud,
}: Props) {
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  if (!recipe || !preset) {
    return (
      <div className="glass flex flex-col items-start gap-3 rounded-3xl border p-5">
        <p className="text-muted-foreground">Pick a drink on the Station first.</p>
        <Button className="h-11" onClick={onGoToStation}>
          Go to the Station
        </Button>
      </div>
    );
  }

  const locked = addOnsLocked(recipe);
  const slider = (
    item: StationItem,
    extra: { hint?: string; readout?: string; lock?: string | null } = {},
  ) => {
    const meta = itemMeta(item, preset);
    return (
      <SliderField
        key={"key" in item ? item.key : item.group}
        label={meta.label}
        value={itemAmount(recipe, item)}
        step={meta.step}
        max={meta.max}
        limit={ceilingFor(recipe, item)}
        unit={meta.unit === "dash" ? "dash" : meta.unit}
        hint={extra.hint ?? rateLabel(rateFor(item, recipe), meta.unit)}
        readout={extra.readout}
        locked={extra.lock}
        disabled={item.group !== "water" && item.group !== "concentrate" && locked}
        onChange={(v) => setAmount(item, v)}
        onGestureStart={onGestureStart}
        onGestureEnd={onGestureEnd}
      />
    );
  };

  const shots = CONCENTRATE_META[preset.concentrate].shots;
  const group = (title: string, children: ReactNode, hint?: string | null) => (
    <section className="glass space-y-4 rounded-3xl border p-4" aria-label={title}>
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
  const baseHint = locked ? "Pour your base first." : null;

  return (
    <div className="space-y-3 lg:columns-2 lg:gap-3 lg:space-y-0 [&>*]:break-inside-avoid lg:[&>*]:mb-3">
      <div className="lg:[column-span:all] desk:hidden">{hud}</div>
      {group(
        "Extraction",
        <>
          {slider({ group: "water" })}
          {slider(
            { group: "concentrate" },
            shots
              ? {
                  readout: `${+(recipe.concentrateMl / SHOT_ML).toFixed(2)} ${recipe.concentrateMl === SHOT_ML ? "shot" : "shots"}`,
                  hint: `1 shot = 30 ml · ${rateLabel(CONCENTRATE_RATE[preset.concentrate], "ml")}`,
                }
              : {},
          )}
        </>,
      )}
      {group(
        "Milk",
        DAIRY_KEYS.map((key) => slider({ group: "dairy", key })),
        baseHint,
      )}
      {group(
        "Flavour",
        SYRUP_KEYS.map((key) => slider({ group: "syrup", key })),
        baseHint ??
          (syrupTotalMl(recipe) >= SYRUP_TOTAL_MAX
            ? `Syrups max out at ${SYRUP_TOTAL_MAX} ml.`
            : `All syrups together: up to ${SYRUP_TOTAL_MAX} ml.`),
      )}
      {group(
        "Foam",
        FOAM_KEYS.map((key) =>
          slider(
            { group: "foam", key },
            { lock: key === "pumpkinCream" ? lockLabel("pumpkinCream", level) : null },
          ),
        ),
        baseHint,
      )}
      {group(
        "Toppings",
        TOPPING_KEYS.map((key) =>
          slider(
            { group: "topping", key },
            { lock: key === "mapleDrizzle" ? lockLabel("mapleDrizzle", level) : null },
          ),
        ),
        baseHint,
      )}
    </div>
  );
}
