// Pure nutrition estimate for a recipe (USDA FoodData Central based).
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

export type Macros = {
  kcal: number;
  carbsG: number;
  fatG: number;
  proteinG: number;
  sugarG: number;
  caffeineMg: number;
};

/** Per unit: [kcal, carbs g, fat g, protein g, sugar g, caffeine mg]. */
type Row = readonly [number, number, number, number, number, number];

// Liquids per ml (≈ g), foams and gram toppings per g, powders per dash (≈ 0.5 g).
const CONCENTRATE: Record<ConcentrateKind, Row> = {
  espresso: [0.09, 0.0167, 0.0018, 0.0012, 0, 2.1], // FDC 171890 espresso; caffeine fixed at 2.1 mg/ml
  decafEspresso: [0.09, 0.0167, 0.0018, 0.0012, 0, 0.1], // FDC 171890 values, decaf caffeine
  brew: [0.01, 0, 0.0002, 0.0012, 0, 1.0], // FDC 171891 brewed coffee; concentrate caffeine 1.0 mg/ml
  blackTea: [0.01, 0.003, 0, 0, 0, 0.4], // FDC 173227 brewed black tea, concentrated
  greenTea: [0.01, 0, 0, 0.002, 0, 0.15], // FDC 171917 brewed green tea
  chai: [0.5, 0.12, 0, 0.002, 0.11, 0.3], // sweetened chai concentrate label average
  herbal: [0.01, 0.002, 0, 0, 0, 0], // FDC 174142 herbal (chamomile, mint) tea
  matcha: [0.3, 0.05, 0.005, 0.02, 0.02, 0.6], // matcha powder in water (FDC 2341737 basis)
  chocolate: [1.4, 0.33, 0.02, 0.02, 0.28, 0], // FDC 168769 chocolate syrup, diluted
};

const DAIRY: Record<DairyKey, Row> = {
  whole: [0.61, 0.048, 0.0325, 0.0315, 0.0505, 0], // FDC 746782 whole milk 3.25%
  oat: [0.5, 0.066, 0.0275, 0.01, 0.04, 0], // FDC 2257046 oat milk (barista)
  almond: [0.15, 0.003, 0.011, 0.006, 0, 0], // FDC 1097550 almond milk, unsweetened
  soy: [0.54, 0.063, 0.018, 0.033, 0.04, 0], // FDC 175215 soy milk, original
  condensed: [4.17, 0.707, 0.113, 0.103, 0.707, 0], // FDC 171265 sweetened condensed milk (×1.3 g/ml)
  coconut: [0.31, 0.029, 0.021, 0.002, 0.025, 0], // FDC 2257045 coconut milk beverage
};

const SYRUP: Record<SyrupKey, Row> = {
  vanilla: [2.67, 0.67, 0, 0, 0.67, 0], // flavouring syrup label average (80 kcal / 30 ml)
  hazelnut: [2.67, 0.67, 0, 0, 0.67, 0], // flavouring syrup label average
  caramel: [2.67, 0.67, 0, 0, 0.67, 0], // flavouring syrup label average
  pumpkinSpice: [2.67, 0.67, 0, 0, 0.67, 0], // flavouring syrup label average
  brownSugar: [2.8, 0.7, 0, 0, 0.7, 0], // FDC 168833 brown sugar syrup basis
};

const FOAM: Record<FoamKey, Row> = {
  coldFoam: [2.0, 0.1, 0.17, 0.02, 0.1, 0], // sweet cream: FDC 170859 heavy cream + milk + syrup
  espressoFoam: [1.6, 0.4, 0, 0.01, 0.4, 0.8], // whipped instant coffee + sugar (FDC 171892 basis)
  pumpkinCream: [2.2, 0.15, 0.17, 0.02, 0.14, 0], // sweet cream + pumpkin spice syrup
};

const TOPPING: Record<ToppingKey, Row> = {
  cinnamon: [1.24, 0.4, 0.006, 0.02, 0.011, 0], // FDC 171320 ground cinnamon, per 0.5 g dash
  nutmeg: [2.6, 0.25, 0.18, 0.03, 0.014, 0], // FDC 170931 ground nutmeg, per 0.5 g dash
  cocoaDust: [1.14, 0.29, 0.07, 0.1, 0.009, 1.15], // FDC 169593 unsweetened cocoa, per 0.5 g dash
  caramelDrizzle: [3.0, 0.7, 0.02, 0.01, 0.6, 0], // FDC 168836 caramel topping
  whippedCream: [2.57, 0.125, 0.22, 0.032, 0.08, 0], // FDC 171262 pressurized whipped cream
  bobaPearls: [1.4, 0.35, 0, 0, 0.15, 0], // FDC 169717 cooked tapioca pearls, syrup-soaked
  chocolateChips: [4.8, 0.64, 0.3, 0.042, 0.55, 0.62], // FDC 169593 semisweet chips
  mapleDrizzle: [2.6, 0.67, 0, 0, 0.6, 0], // FDC 169661 maple syrup
};

function add(total: number[], row: Row, amount: number) {
  for (let i = 0; i < 6; i++) total[i]! += row[i]! * amount;
}

/** Raw (unrounded) macros per drink. */
export function nutritionRaw(recipe: Recipe): Macros {
  const preset = getPreset(recipe.baseId);
  if (!preset) throw new Error("Unknown base");
  const t = [0, 0, 0, 0, 0, 0];
  add(t, CONCENTRATE[preset.concentrate], recipe.concentrateMl);
  for (const k of DAIRY_KEYS) add(t, DAIRY[k], recipe.dairy[k]);
  for (const k of SYRUP_KEYS) add(t, SYRUP[k], recipe.syrups[k]);
  for (const k of FOAM_KEYS) add(t, FOAM[k], recipe.foams[k]);
  for (const k of TOPPING_KEYS) add(t, TOPPING[k], recipe.toppings[k]);
  return {
    kcal: t[0]!,
    carbsG: t[1]!,
    fatG: t[2]!,
    proteinG: t[3]!,
    sugarG: t[4]!,
    caffeineMg: t[5]!,
  };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Display rounding: kcal and caffeine whole, grams to 1 decimal. */
export function roundMacros(m: Macros): Macros {
  return {
    kcal: Math.round(m.kcal),
    carbsG: round1(m.carbsG),
    fatG: round1(m.fatG),
    proteinG: round1(m.proteinG),
    sugarG: round1(m.sugarG),
    caffeineMg: Math.round(m.caffeineMg),
  };
}

export function nutrition(recipe: Recipe): Macros {
  return roundMacros(nutritionRaw(recipe));
}

export function sumMacros(items: { macros: Macros; quantity: number }[]): Macros {
  const total: Macros = { kcal: 0, carbsG: 0, fatG: 0, proteinG: 0, sugarG: 0, caffeineMg: 0 };
  for (const { macros, quantity } of items) {
    for (const key of Object.keys(total) as (keyof Macros)[]) total[key] += macros[key] * quantity;
  }
  return roundMacros(total);
}
