// Display labels for rates, premiums, locks and drink names.
import { UNLOCK_LEVEL } from "@/features/rewards/levels";
import { formatMoney } from "@/lib/format";
import { defaultRecipe, getPreset, type Recipe, type Unit } from "./catalog";
import { PREMIUM_SURCHARGE } from "./pricing-config";
import { recipeHash } from "./recipe";

export function rateLabel(centavosPerUnit: number, unit: Unit): string {
  if (centavosPerUnit === 0) return "Free";
  return `+${formatMoney(centavosPerUnit)}/${unit}`;
}

export function premiumLabel(key: string): string | null {
  const fee = PREMIUM_SURCHARGE[key as keyof typeof PREMIUM_SURCHARGE];
  return fee ? `+${formatMoney(fee).replace(".00", "")} flat` : null;
}

export function lockLabel(key: "mapleDrizzle" | "pumpkinCream", level: number): string | null {
  const needed = UNLOCK_LEVEL[key];
  return level >= needed ? null : `Unlocks at Level ${needed}`;
}

export function isPresetDefault(recipe: Recipe): boolean {
  return (
    !!getPreset(recipe.baseId) && recipeHash(recipe) === recipeHash(defaultRecipe(recipe.baseId))
  );
}

/** "Cafe Latte" for the untouched preset, "Custom Cafe Latte" once edited. */
export function drinkName(recipe: Recipe): string {
  const preset = getPreset(recipe.baseId);
  if (!preset) return "Custom drink";
  return isPresetDefault(recipe) ? preset.name : `Custom ${preset.name}`;
}
