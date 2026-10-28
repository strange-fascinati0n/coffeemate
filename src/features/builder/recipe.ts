// Recipe shape (Zod), validation, stable hash and step rules.
import { z } from "zod";
import { UNLOCK_LEVEL } from "@/features/rewards/levels";
import {
  BASE_MIN_ML,
  CONCENTRATE_LIMITS,
  CONCENTRATE_META,
  CUP_CAPACITY_ML,
  DAIRY_KEYS,
  DAIRY_META,
  FOAM_KEYS,
  FOAM_META,
  getPreset,
  liquidMl,
  STRONG_BASE_KINDS,
  STRONG_CONCENTRATE_MIN_ML,
  SYRUP_KEYS,
  SYRUP_META,
  SYRUP_TOTAL_MAX,
  syrupTotalMl,
  TOPPING_KEYS,
  TOPPING_META,
  WATER_META,
  type IngredientMeta,
  type Recipe,
  type Unit,
} from "./catalog";

const amount = (meta: IngredientMeta) =>
  z
    .number()
    .int()
    .min(0)
    .max(meta.max, { error: `${meta.label} can be at most ${meta.max} ${meta.unit}` })
    .refine((n) => n % meta.step === 0, { error: `${meta.label} moves in steps of ${meta.step}` });

function group<K extends string>(keys: readonly K[], meta: Record<K, IngredientMeta>) {
  return z.object(
    Object.fromEntries(keys.map((k) => [k, amount(meta[k])])) as Record<
      K,
      ReturnType<typeof amount>
    >,
  );
}

export const recipeSchema = z.object({
  baseId: z.string().min(1).max(64),
  waterMl: amount(WATER_META),
  concentrateMl: amount({ label: "Concentrate", unit: "ml", ...CONCENTRATE_LIMITS }),
  dairy: group(DAIRY_KEYS, DAIRY_META),
  syrups: group(SYRUP_KEYS, SYRUP_META),
  foams: group(FOAM_KEYS, FOAM_META),
  toppings: group(TOPPING_KEYS, TOPPING_META),
});

export const SEQUENCE_ERROR = "Pour your base first.";

export type RecipeCheck = { ok: true; recipe: Recipe } | { ok: false; errors: string[] };

/** Step 2 minimum: water + concentrate ≥ 60 ml, and ≥ 30 ml concentrate for espresso/matcha bases. */
export function baseIsPoured(recipe: Recipe): boolean {
  const preset = getPreset(recipe.baseId);
  if (!preset) return false;
  if (recipe.waterMl + recipe.concentrateMl < BASE_MIN_ML) return false;
  if (
    STRONG_BASE_KINDS.includes(preset.concentrate) &&
    recipe.concentrateMl < STRONG_CONCENTRATE_MIN_ML
  ) {
    return false;
  }
  return true;
}

function hasAddOns(recipe: Recipe): boolean {
  return [recipe.dairy, recipe.syrups, recipe.foams, recipe.toppings].some((g) =>
    Object.values(g).some((v) => v > 0),
  );
}

/** Items the user's level doesn't unlock yet (keys). */
export function lockedItemsUsed(recipe: Recipe, level: number): string[] {
  const locked: string[] = [];
  if (recipe.toppings.mapleDrizzle > 0 && level < UNLOCK_LEVEL.mapleDrizzle)
    locked.push("mapleDrizzle");
  if (recipe.foams.pumpkinCream > 0 && level < UNLOCK_LEVEL.pumpkinCream)
    locked.push("pumpkinCream");
  return locked;
}

/** Full validation, run on the server for every order and creation. */
export function validateRecipe(input: unknown, opts: { level: number }): RecipeCheck {
  const parsed = recipeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => i.message) };
  const recipe = parsed.data as Recipe;
  const errors: string[] = [];
  if (!getPreset(recipe.baseId)) errors.push("That drink base is no longer available.");
  else {
    if (liquidMl(recipe) > CUP_CAPACITY_ML) errors.push(`The cup holds ${CUP_CAPACITY_ML} ml.`);
    if (syrupTotalMl(recipe) > SYRUP_TOTAL_MAX)
      errors.push(`Syrups can total at most ${SYRUP_TOTAL_MAX} ml.`);
    if (hasAddOns(recipe) && !baseIsPoured(recipe)) errors.push(SEQUENCE_ERROR);
    if (lockedItemsUsed(recipe, opts.level).length)
      errors.push("That item unlocks at a higher level.");
  }
  return errors.length ? { ok: false, errors } : { ok: true, recipe };
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== 0 && v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Stable 53-bit hash (cyrb53) of the normalized recipe: key order and zero fields don't matter. */
export function recipeHash(recipe: Recipe): string {
  const str = canonical(recipe);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

// ---- Builder steps ---------------------------------------------------------

export const STEPS = [
  { n: 1, label: "Base" },
  { n: 2, label: "Extraction" },
  { n: 3, label: "Dairy" },
  { n: 4, label: "Flavour" },
  { n: 5, label: "Foam & Toppings" },
] as const;

export type StepStatus = "done" | "active" | "open" | "locked";
export type StepInfo = { n: number; status: StepStatus; lockedHint: string | null };

/**
 * Which steps are locked, done or active. `furthest` is the furthest step the user has
 * reached with Next; steps beyond it stay locked, and steps 3–5 lock again when Step 2 is invalid.
 */
export function stepState(recipe: Recipe | null, current: number, furthest: number): StepInfo[] {
  const hasBase = !!recipe && !!getPreset(recipe.baseId);
  const poured = !!recipe && baseIsPoured(recipe);
  return STEPS.map(({ n }) => {
    let blocker: number | null = null;
    if (n >= 2 && !hasBase) blocker = 1;
    else if (n >= 3 && !poured) blocker = 2;
    else if (n > furthest) blocker = n - 1;
    if (blocker !== null && n !== current) {
      return { n, status: "locked" as const, lockedHint: `Finish step ${blocker} first` };
    }
    if (n === current) return { n, status: "active" as const, lockedHint: null };
    return { n, status: n < current ? ("done" as const) : ("open" as const), lockedHint: null };
  });
}

/** Whether "Next" is allowed on a step (steps 3–5 accept zero). */
export function canAdvance(recipe: Recipe | null, step: number): boolean {
  if (step === 1) return !!recipe && !!getPreset(recipe.baseId);
  if (step === 2) return !!recipe && baseIsPoured(recipe);
  return !!recipe && baseIsPoured(recipe);
}

// ---- Ingredient rows (orders, receipts, admin metrics) ----------------------

export type IngredientGroup = "base" | "water" | "dairy" | "syrup" | "foam" | "topping";
export type IngredientRow = {
  group: IngredientGroup;
  key: string;
  label: string;
  amount: number;
  unit: Unit;
};

export function ingredientRows(recipe: Recipe): IngredientRow[] {
  const preset = getPreset(recipe.baseId);
  const rows: IngredientRow[] = [];
  if (preset && recipe.concentrateMl > 0) {
    rows.push({
      group: "base",
      key: preset.concentrate,
      label: CONCENTRATE_META[preset.concentrate].label,
      amount: recipe.concentrateMl,
      unit: "ml",
    });
  }
  if (recipe.waterMl > 0)
    rows.push({ group: "water", key: "water", label: "Water", amount: recipe.waterMl, unit: "ml" });
  for (const k of DAIRY_KEYS) {
    if (recipe.dairy[k] > 0)
      rows.push({
        group: "dairy",
        key: k,
        label: DAIRY_META[k].label,
        amount: recipe.dairy[k],
        unit: "ml",
      });
  }
  for (const k of SYRUP_KEYS) {
    if (recipe.syrups[k] > 0)
      rows.push({
        group: "syrup",
        key: k,
        label: `${SYRUP_META[k].label} syrup`,
        amount: recipe.syrups[k],
        unit: "ml",
      });
  }
  for (const k of FOAM_KEYS) {
    if (recipe.foams[k] > 0)
      rows.push({
        group: "foam",
        key: k,
        label: FOAM_META[k].label,
        amount: recipe.foams[k],
        unit: "g",
      });
  }
  for (const k of TOPPING_KEYS) {
    const meta = TOPPING_META[k];
    if (recipe.toppings[k] > 0)
      rows.push({
        group: "topping",
        key: k,
        label: meta.label,
        amount: recipe.toppings[k],
        unit: meta.unit,
      });
  }
  return rows;
}

export function formatAmount(amount: number, unit: Unit): string {
  if (unit === "dash") return `${amount} ${amount === 1 ? "dash" : "dashes"}`;
  return `${amount} ${unit}`;
}

/** Short one-line summary for lists: "60 ml espresso · 210 ml oat milk · vanilla". */
export function recipeSummary(recipe: Recipe, max = 3): string {
  const rows = ingredientRows(recipe).filter((r) => r.group !== "water");
  const parts = rows
    .slice(0, max)
    .map((r) => `${formatAmount(r.amount, r.unit)} ${r.label.toLowerCase()}`);
  if (rows.length > max) parts.push(`+${rows.length - max} more`);
  return parts.join(" · ");
}

/**
 * Keeps the parts of a stored recipe that are still valid in today's catalog
 * (used when a saved drink needs an update). Returns null if the base is gone.
 */
export function salvageRecipe(input: unknown, level: number): Recipe | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<Recipe>;
  const preset = raw.baseId ? getPreset(raw.baseId) : undefined;
  if (!preset) return null;
  const pick = <K extends string>(
    keys: readonly K[],
    meta: Record<K, IngredientMeta>,
    src: unknown,
  ) =>
    Object.fromEntries(
      keys.map((k) => {
        const v = (src as Record<string, unknown> | undefined)?.[k];
        const n =
          typeof v === "number" &&
          Number.isInteger(v) &&
          v >= 0 &&
          v <= meta[k].max &&
          v % meta[k].step === 0
            ? v
            : 0;
        return [k, n];
      }),
    ) as Record<K, number>;
  const clampTo = (v: unknown, meta: { step: number; max: number }) =>
    typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= meta.max && v % meta.step === 0
      ? v
      : 0;
  const recipe: Recipe = {
    baseId: preset.id,
    waterMl: clampTo(raw.waterMl, WATER_META),
    concentrateMl: clampTo(raw.concentrateMl, CONCENTRATE_LIMITS),
    dairy: pick(DAIRY_KEYS, DAIRY_META, raw.dairy),
    syrups: pick(SYRUP_KEYS, SYRUP_META, raw.syrups),
    foams: pick(FOAM_KEYS, FOAM_META, raw.foams),
    toppings: pick(TOPPING_KEYS, TOPPING_META, raw.toppings),
  };
  for (const key of lockedItemsUsed(recipe, level)) {
    if (key === "mapleDrizzle") recipe.toppings.mapleDrizzle = 0;
    if (key === "pumpkinCream") recipe.foams.pumpkinCream = 0;
  }
  return recipe;
}
