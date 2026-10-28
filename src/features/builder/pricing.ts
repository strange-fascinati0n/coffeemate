// Pure pricing rules for a drink recipe (VAT-inclusive centavos).
import { DAIRY_KEYS, FOAM_KEYS, getPreset, SYRUP_KEYS, TOPPING_KEYS, type Recipe } from "./catalog";
import {
  CONCENTRATE_RATE,
  DAIRY_RATE,
  FOAM_RATE,
  PREMIUM_SURCHARGE,
  PRICE_FLOOR_RATIO,
  SYRUP_RATE,
  TOPPING_RATE,
  WATER_RATE,
} from "./pricing-config";

export type PriceQuote = {
  presetCentavos: number;
  deltaCentavos: number;
  surchargeCentavos: number;
  unitCentavos: number;
  floored: boolean;
};

/** Round to the nearest whole peso, half up (works for negatives too). */
export function roundToPeso(centavos: number): number {
  return Math.floor(centavos / 100 + 0.5) * 100;
}

export function quoteRecipe(recipe: Recipe): PriceQuote {
  const preset = getPreset(recipe.baseId);
  if (!preset) throw new Error("Unknown base");
  const d = preset.defaults;

  let delta = (recipe.waterMl - d.waterMl) * WATER_RATE;
  delta += (recipe.concentrateMl - d.concentrateMl) * CONCENTRATE_RATE[preset.concentrate];
  for (const k of DAIRY_KEYS) delta += (recipe.dairy[k] - d.dairy[k]) * DAIRY_RATE[k];
  for (const k of SYRUP_KEYS) delta += (recipe.syrups[k] - d.syrups[k]) * SYRUP_RATE[k];
  for (const k of FOAM_KEYS) delta += (recipe.foams[k] - d.foams[k]) * FOAM_RATE[k];
  for (const k of TOPPING_KEYS) delta += (recipe.toppings[k] - d.toppings[k]) * TOPPING_RATE[k];

  const floor = Math.round(PRICE_FLOOR_RATIO * preset.priceCentavos);
  const raw = preset.priceCentavos + delta;
  const floored = raw < floor;
  const beforeSurcharge = roundToPeso(Math.max(floor, raw));

  let surcharge = 0;
  for (const [key, amount] of Object.entries(PREMIUM_SURCHARGE)) {
    const k = key as keyof typeof PREMIUM_SURCHARGE;
    if (recipe.toppings[k] > 0 && d.toppings[k] === 0) surcharge += amount ?? 0;
  }

  return {
    presetCentavos: preset.priceCentavos,
    deltaCentavos: delta,
    surchargeCentavos: surcharge,
    unitCentavos: beforeSurcharge + surcharge,
    floored,
  };
}

export function priceRecipe(recipe: Recipe): number {
  return quoteRecipe(recipe).unitCentavos;
}
