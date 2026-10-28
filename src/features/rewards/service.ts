// Pure reward rules: EXP, Coffee Beans, level discount and badges.
import { liquidMl, SYRUP_KEYS, type Recipe } from "@/features/builder/catalog";
import { levelDiscountPercent } from "./levels";

export const EXP_PER_DRINK = 50;
export const EXP_PER_10_PESOS = 1;
export const EXP_NEW_CREATION = 25;

/** +50 per drink, plus 1 per ₱10 of the order total (floor). */
export function expForOrder(drinkCount: number, totalCentavos: number): number {
  return drinkCount * EXP_PER_DRINK + Math.floor(totalCentavos / 1000) * EXP_PER_10_PESOS;
}

export const WELCOME_BEANS = 100;
export const BEAN_VALUE_CENTAVOS = 50;
export const BEANS_STEP = 10;
export const DEMO_TOPUP_CENTAVOS = 50_000;

/** 1 Bean per ₱10 paid with e-wallet or CoffeeCoins (floor). Paying fully with Beans earns 0. */
export function beansEarned(paidCentavos: number): number {
  return Math.max(0, Math.floor(paidCentavos / 1000));
}

/** Beans can cover at most half the amount due, in steps of 10, and never more than the balance. */
export function maxSpendableBeans(amountDueCentavos: number, balance: number): number {
  const halfInBeans = Math.floor(amountDueCentavos / 2 / BEAN_VALUE_CENTAVOS);
  const cap = Math.min(Math.max(0, balance), halfInBeans);
  return Math.floor(cap / BEANS_STEP) * BEANS_STEP;
}

/** Snaps a requested amount to a valid one (10-Bean steps, within the cap). */
export function clampBeans(requested: number, max: number): number {
  const safe = Math.max(0, Math.min(Math.floor(requested), max));
  return Math.floor(safe / BEANS_STEP) * BEANS_STEP;
}

export function beansValueCentavos(beans: number): number {
  return beans * BEAN_VALUE_CENTAVOS;
}

/** Level perk on the drinks subtotal, rounded half up to the centavo. */
export function levelDiscountCentavos(subtotalCentavos: number, level: number): number {
  const pct = levelDiscountPercent(level);
  return Math.floor((subtotalCentavos * pct) / 100 + 0.5);
}

// ---- Badges ----------------------------------------------------------------

export const BADGES = [
  {
    key: "mad_chemist",
    name: "The Mad Chemist",
    hint: "Make one drink with all 5 syrups (5 ml or more each).",
  },
  {
    key: "autumn_purist",
    name: "Autumn Purist",
    hint: "Make a drink with Pumpkin Spice syrup and a dash of cinnamon.",
  },
  {
    key: "keto_king",
    name: "Keto King",
    hint: "Order a drink with 0.0 g sugar and at least 120 ml.",
  },
  { key: "first_sip", name: "First Sip", hint: "Place your first order." },
  { key: "bean_counter", name: "Bean Counter", hint: "Spend Coffee Beans for the first time." },
  { key: "recipe_collector", name: "Recipe Collector", hint: "Save 5 creations." },
] as const;

export type BadgeKey = (typeof BADGES)[number]["key"];

export function isMadChemist(recipe: Recipe): boolean {
  return SYRUP_KEYS.every((k) => recipe.syrups[k] >= 5);
}

export function isAutumnPurist(recipe: Recipe): boolean {
  return recipe.syrups.pumpkinSpice > 0 && recipe.toppings.cinnamon >= 1;
}

/** Uses displayed sugar (1 decimal) so "0.0 g" means keto. */
export function isKeto(recipe: Recipe, sugarG: number): boolean {
  return Math.round(sugarG * 10) / 10 === 0 && liquidMl(recipe) >= 120;
}

type DrinkFacts = { recipe: Recipe; sugarG: number };

export function badgesForOrder(input: {
  drinks: DrinkFacts[];
  isFirstOrder: boolean;
  beansSpent: number;
  owned: ReadonlySet<string>;
}): BadgeKey[] {
  const earned = new Set<BadgeKey>();
  for (const d of input.drinks) {
    if (isMadChemist(d.recipe)) earned.add("mad_chemist");
    if (isAutumnPurist(d.recipe)) earned.add("autumn_purist");
    if (isKeto(d.recipe, d.sugarG)) earned.add("keto_king");
  }
  if (input.isFirstOrder) earned.add("first_sip");
  if (input.beansSpent > 0) earned.add("bean_counter");
  return [...earned].filter((k) => !input.owned.has(k));
}

export function badgesForCreation(input: {
  recipe: Recipe;
  activeCreationCount: number;
  owned: ReadonlySet<string>;
}): BadgeKey[] {
  const earned: BadgeKey[] = [];
  if (isMadChemist(input.recipe)) earned.push("mad_chemist");
  if (isAutumnPurist(input.recipe)) earned.push("autumn_purist");
  if (input.activeCreationCount >= 5) earned.push("recipe_collector");
  return earned.filter((k) => !input.owned.has(k));
}

export const LEDGER_LABEL: Record<string, string> = {
  welcome: "Welcome Beans",
  order_earn: "Earned on order",
  order_spend: "Spent on order",
  topup_demo: "Demo top-up",
};
