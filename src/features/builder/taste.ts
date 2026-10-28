// Pure taste profile: boldness, sweetness, creaminess, spice (0–100).
import {
  DAIRY_KEYS,
  FOAM_KEYS,
  getPreset,
  SYRUP_KEYS,
  TOPPING_KEYS,
  type ConcentrateKind,
  type DairyKey,
  type FoamKey,
  type Recipe,
  type SyrupKey,
  type ToppingKey,
} from "./catalog";

export type Taste = { boldness: number; sweetness: number; creaminess: number; spice: number };

export const TASTE_AXES = [
  { key: "boldness", label: "Boldness / Bitterness" },
  { key: "sweetness", label: "Sweetness" },
  { key: "creaminess", label: "Creaminess" },
  { key: "spice", label: "Spice / Aroma" },
] as const;

/** Per unit: [boldness, sweetness, creaminess, spice]. Signs are fixed per axis so rules stay monotonic. */
type Vec = readonly [number, number, number, number];

const WATER: Vec = [-0.08, 0, 0, 0];

const CONCENTRATE: Record<ConcentrateKind, Vec> = {
  espresso: [1.2, 0, 0, 0],
  decafEspresso: [1.0, 0, 0, 0],
  brew: [0.6, 0, 0, 0],
  blackTea: [0.7, 0, 0, 0.05],
  greenTea: [0.5, 0, 0, 0.02],
  chai: [0.4, 0.15, 0, 0.5],
  herbal: [0.2, 0, 0, 0.15],
  matcha: [1.2, 0.05, 0.05, 0],
  chocolate: [0.3, 0.6, 0.1, 0],
};

// Dairy never raises boldness and never lowers creaminess.
const DAIRY: Record<DairyKey, Vec> = {
  whole: [-0.1, 0.05, 0.3, 0],
  oat: [-0.1, 0.07, 0.25, 0],
  almond: [-0.1, 0, 0.18, 0],
  soy: [-0.1, 0.03, 0.22, 0],
  condensed: [-0.15, 1.2, 0.6, 0],
  coconut: [-0.1, 0.06, 0.25, 0.02],
};

const SYRUP: Record<SyrupKey, Vec> = {
  vanilla: [0, 1.6, 0, 0],
  hazelnut: [0.05, 1.5, 0, 0.05],
  caramel: [0.05, 1.7, 0.05, 0],
  pumpkinSpice: [0, 1.4, 0, 1.5],
  brownSugar: [0.05, 1.6, 0, 0.05],
};

const FOAM: Record<FoamKey, Vec> = {
  coldFoam: [0, 0.5, 1.0, 0],
  espressoFoam: [0.8, 0.4, 0.3, 0],
  pumpkinCream: [0, 0.6, 0.9, 0.6],
};

const TOPPING: Record<ToppingKey, Vec> = {
  cinnamon: [0, 0, 0, 6],
  nutmeg: [0, 0, 0, 6],
  cocoaDust: [2, 0, 0, 1],
  caramelDrizzle: [0, 1.2, 0.1, 0],
  whippedCream: [0, 0.4, 0.7, 0],
  bobaPearls: [0, 0.3, 0.1, 0],
  chocolateChips: [0.3, 0.9, 0.1, 0],
  mapleDrizzle: [0, 1.1, 0, 0.2],
};

const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

export function tasteProfile(recipe: Recipe): Taste {
  const preset = getPreset(recipe.baseId);
  if (!preset) throw new Error("Unknown base");
  const t = [0, 0, 0, 0];
  const add = (v: Vec, amount: number) => {
    for (let i = 0; i < 4; i++) t[i]! += v[i]! * amount;
  };
  add(WATER, recipe.waterMl);
  add(CONCENTRATE[preset.concentrate], recipe.concentrateMl);
  for (const k of DAIRY_KEYS) add(DAIRY[k], recipe.dairy[k]);
  for (const k of SYRUP_KEYS) add(SYRUP[k], recipe.syrups[k]);
  for (const k of FOAM_KEYS) add(FOAM[k], recipe.foams[k]);
  for (const k of TOPPING_KEYS) add(TOPPING[k], recipe.toppings[k]);
  return {
    boldness: clamp(t[0]!),
    sweetness: clamp(t[1]!),
    creaminess: clamp(t[2]!),
    spice: clamp(t[3]!),
  };
}
