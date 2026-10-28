// Drink catalog: ingredients, presets and their default recipes.
// Prices: CBTL PH regular, VAT-inclusive; "est" = delivery price ÷ 1.25.

export const DAIRY_KEYS = ["whole", "oat", "almond", "soy", "condensed", "coconut"] as const;
export const SYRUP_KEYS = ["vanilla", "hazelnut", "caramel", "pumpkinSpice", "brownSugar"] as const;
export const FOAM_KEYS = ["coldFoam", "espressoFoam", "pumpkinCream"] as const;
export const DASH_TOPPING_KEYS = ["cinnamon", "nutmeg", "cocoaDust"] as const;
export const GRAM_TOPPING_KEYS = [
  "caramelDrizzle",
  "whippedCream",
  "bobaPearls",
  "chocolateChips",
  "mapleDrizzle",
] as const;
export const TOPPING_KEYS = [...DASH_TOPPING_KEYS, ...GRAM_TOPPING_KEYS] as const;

export type DairyKey = (typeof DAIRY_KEYS)[number];
export type SyrupKey = (typeof SYRUP_KEYS)[number];
export type FoamKey = (typeof FOAM_KEYS)[number];
export type ToppingKey = (typeof TOPPING_KEYS)[number];

export const CONCENTRATE_KINDS = [
  "espresso",
  "decafEspresso",
  "brew",
  "blackTea",
  "greenTea",
  "chai",
  "herbal",
  "matcha",
  "chocolate",
] as const;
export type ConcentrateKind = (typeof CONCENTRATE_KINDS)[number];

export const CATEGORIES = [
  { id: "coffee", label: "Coffee" },
  { id: "decaf", label: "Decaf" },
  { id: "tea", label: "Tea" },
  { id: "nonCaffeinated", label: "Non-Caffeinated" },
  { id: "cold", label: "Cold Drinks" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

export type Recipe = {
  baseId: string;
  waterMl: number;
  concentrateMl: number;
  dairy: Record<DairyKey, number>;
  syrups: Record<SyrupKey, number>;
  foams: Record<FoamKey, number>;
  toppings: Record<ToppingKey, number>;
};

export type Unit = "ml" | "g" | "dash";

export type IngredientMeta = { label: string; unit: Unit; step: number; max: number };

export const CONCENTRATE_META: Record<ConcentrateKind, { label: string; shots: boolean }> = {
  espresso: { label: "Espresso", shots: true },
  decafEspresso: { label: "Decaf espresso", shots: true },
  brew: { label: "Cold brew concentrate", shots: false },
  blackTea: { label: "Black tea", shots: false },
  greenTea: { label: "Green tea", shots: false },
  chai: { label: "Chai concentrate", shots: false },
  herbal: { label: "Herbal tea", shots: false },
  matcha: { label: "Matcha base", shots: false },
  chocolate: { label: "Chocolate base", shots: false },
};

/** Concentrates that need ≥ 30 ml before anything else can be added. */
export const STRONG_BASE_KINDS: readonly ConcentrateKind[] = [
  "espresso",
  "decafEspresso",
  "matcha",
];

export const WATER_META: IngredientMeta = { label: "Water", unit: "ml", step: 10, max: 400 };
export const CONCENTRATE_LIMITS = { step: 10, max: 240 } as const;
export const SHOT_ML = 30;

export const DAIRY_META: Record<DairyKey, IngredientMeta> = {
  whole: { label: "Whole milk", unit: "ml", step: 10, max: 300 },
  oat: { label: "Oat milk", unit: "ml", step: 10, max: 300 },
  almond: { label: "Almond milk (unsweetened)", unit: "ml", step: 10, max: 300 },
  soy: { label: "Soy milk", unit: "ml", step: 10, max: 300 },
  condensed: { label: "Condensed milk", unit: "ml", step: 10, max: 300 },
  coconut: { label: "Coconut milk", unit: "ml", step: 10, max: 300 },
};

export const SYRUP_META: Record<SyrupKey, IngredientMeta> = {
  vanilla: { label: "Vanilla", unit: "ml", step: 5, max: 30 },
  hazelnut: { label: "Hazelnut", unit: "ml", step: 5, max: 30 },
  caramel: { label: "Caramel", unit: "ml", step: 5, max: 30 },
  pumpkinSpice: { label: "Pumpkin Spice", unit: "ml", step: 5, max: 30 },
  brownSugar: { label: "Brown Sugar", unit: "ml", step: 5, max: 30 },
};
export const SYRUP_TOTAL_MAX = 60;

export const FOAM_META: Record<FoamKey, IngredientMeta> = {
  coldFoam: { label: "Cold Foam", unit: "g", step: 5, max: 40 },
  espressoFoam: { label: "Espresso Foam", unit: "g", step: 5, max: 40 },
  pumpkinCream: { label: "Pumpkin Cream Foam", unit: "g", step: 5, max: 40 },
};

export const TOPPING_META: Record<ToppingKey, IngredientMeta> = {
  cinnamon: { label: "Cinnamon", unit: "dash", step: 1, max: 6 },
  nutmeg: { label: "Nutmeg", unit: "dash", step: 1, max: 6 },
  cocoaDust: { label: "Cocoa Dust", unit: "dash", step: 1, max: 6 },
  caramelDrizzle: { label: "Caramel Drizzle", unit: "g", step: 5, max: 30 },
  whippedCream: { label: "Whipped Cream", unit: "g", step: 5, max: 60 },
  bobaPearls: { label: "Boba Pearls", unit: "g", step: 10, max: 100 },
  chocolateChips: { label: "Chocolate Chips", unit: "g", step: 5, max: 30 },
  mapleDrizzle: { label: "Maple Drizzle", unit: "g", step: 5, max: 30 },
};

/** Liquids that count toward the 480 ml cup. Foams and toppings don't. */
export const CUP_CAPACITY_ML = 480;
/** Step 2 needs this much water + concentrate before dairy, syrups or toppings. */
export const BASE_MIN_ML = 60;
export const STRONG_CONCENTRATE_MIN_ML = 30;

export type PriceSource = "list" | "est";

export type Preset = {
  id: string;
  name: string;
  category: CategoryId;
  priceCentavos: number;
  source: PriceSource;
  concentrate: ConcentrateKind;
  iced: boolean;
  defaults: Omit<Recipe, "baseId">;
};

type Partial3<T> = { [K in keyof T]?: Partial<T[K]> | T[K] };

function zeros<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

export function emptyRecipe(baseId = ""): Recipe {
  return {
    baseId,
    waterMl: 0,
    concentrateMl: 0,
    dairy: zeros(DAIRY_KEYS),
    syrups: zeros(SYRUP_KEYS),
    foams: zeros(FOAM_KEYS),
    toppings: zeros(TOPPING_KEYS),
  };
}

function preset(
  id: string,
  name: string,
  category: CategoryId,
  pesos: number,
  source: PriceSource,
  concentrate: ConcentrateKind,
  iced: boolean,
  d: { waterMl?: number; concentrateMl: number } & Partial3<
    Pick<Recipe, "dairy" | "syrups" | "foams" | "toppings">
  >,
): Preset {
  const base = emptyRecipe();
  return {
    id,
    name,
    category,
    priceCentavos: pesos * 100,
    source,
    concentrate,
    iced,
    defaults: {
      waterMl: d.waterMl ?? 0,
      concentrateMl: d.concentrateMl,
      dairy: { ...base.dairy, ...d.dairy },
      syrups: { ...base.syrups, ...d.syrups },
      foams: { ...base.foams, ...d.foams },
      toppings: { ...base.toppings, ...d.toppings },
    },
  };
}

// Mocha drinks use espresso plus cocoa dust and whipped cream (one concentrate per drink).
export const PRESETS: readonly Preset[] = [
  preset("espresso", "Espresso", "coffee", 115, "list", "espresso", false, { concentrateMl: 60 }),
  preset("americano", "Americano", "coffee", 135, "list", "espresso", false, {
    waterMl: 240,
    concentrateMl: 60,
  }),
  preset("cappuccino", "Cappuccino", "coffee", 138, "list", "espresso", false, {
    concentrateMl: 60,
    dairy: { whole: 180 },
    toppings: { cocoaDust: 1 },
  }),
  preset("cafe-latte", "Cafe Latte", "coffee", 153, "list", "espresso", false, {
    concentrateMl: 60,
    dairy: { whole: 210 },
  }),
  preset("vanilla-latte", "Vanilla Latte", "coffee", 166, "list", "espresso", false, {
    concentrateMl: 60,
    dairy: { whole: 210 },
    syrups: { vanilla: 20 },
  }),
  preset("mocha-latte", "Mocha Latte", "coffee", 168, "list", "espresso", false, {
    concentrateMl: 60,
    dairy: { whole: 180 },
    toppings: { cocoaDust: 3, whippedCream: 20 },
  }),
  preset("caramel-macchiato", "Caramel Macchiato", "coffee", 171, "list", "espresso", false, {
    concentrateMl: 60,
    dairy: { whole: 210 },
    syrups: { vanilla: 15 },
    toppings: { caramelDrizzle: 10 },
  }),

  preset("decaf-americano", "Decaf Americano", "decaf", 135, "est", "decafEspresso", false, {
    waterMl: 240,
    concentrateMl: 60,
  }),
  preset("decaf-latte", "Decaf Latte", "decaf", 153, "est", "decafEspresso", false, {
    concentrateMl: 60,
    dairy: { whole: 210 },
  }),
  preset("decaf-mocha-latte", "Decaf Mocha Latte", "decaf", 168, "est", "decafEspresso", false, {
    concentrateMl: 60,
    dairy: { whole: 180 },
    toppings: { cocoaDust: 3, whippedCream: 20 },
  }),

  preset("english-breakfast", "English Breakfast Tea", "tea", 168, "est", "blackTea", false, {
    waterMl: 240,
    concentrateMl: 60,
  }),
  preset("jasmine-green", "Jasmine Green Tea", "tea", 168, "est", "greenTea", false, {
    waterMl: 240,
    concentrateMl: 60,
  }),
  preset("matcha-latte", "Matcha Latte", "tea", 196, "est", "matcha", false, {
    waterMl: 20,
    concentrateMl: 40,
    dairy: { whole: 200 },
  }),
  preset("chai-latte", "Chai Tea Latte", "tea", 196, "est", "chai", false, {
    concentrateMl: 90,
    dairy: { whole: 180 },
  }),

  preset("lemon-chamomile", "Lemon Chamomile Tea", "nonCaffeinated", 168, "est", "herbal", false, {
    waterMl: 240,
    concentrateMl: 60,
  }),
  preset(
    "moroccan-mint",
    "Moroccan Mint Herbal Tea",
    "nonCaffeinated",
    168,
    "est",
    "herbal",
    false,
    {
      waterMl: 240,
      concentrateMl: 60,
    },
  ),
  preset(
    "double-chocolate",
    "Double Chocolate Latte",
    "nonCaffeinated",
    173,
    "list",
    "chocolate",
    false,
    {
      concentrateMl: 60,
      dairy: { whole: 210 },
      toppings: { whippedCream: 20 },
    },
  ),
  preset(
    "white-chocolate-dream",
    "White Chocolate Dream Latte",
    "nonCaffeinated",
    172,
    "list",
    "chocolate",
    false,
    {
      concentrateMl: 60,
      dairy: { whole: 210 },
      syrups: { vanilla: 10 },
      toppings: { whippedCream: 20 },
    },
  ),

  preset("cold-brew", "Cold Brew", "cold", 160, "est", "brew", true, {
    waterMl: 150,
    concentrateMl: 120,
  }),
  preset("cold-brew-latte", "Cold Brew Latte", "cold", 168, "list", "brew", true, {
    concentrateMl: 120,
    dairy: { whole: 150 },
  }),
  preset("iced-americano", "Iced Americano", "cold", 148, "est", "espresso", true, {
    waterMl: 240,
    concentrateMl: 60,
  }),
  preset("iced-cafe-latte", "Iced Cafe Latte", "cold", 160, "est", "espresso", true, {
    concentrateMl: 60,
    dairy: { whole: 210 },
  }),
  preset(
    "iced-caramel-macchiato",
    "Iced Caramel Macchiato",
    "cold",
    196,
    "list",
    "espresso",
    true,
    {
      concentrateMl: 60,
      dairy: { whole: 210 },
      syrups: { vanilla: 15 },
      toppings: { caramelDrizzle: 10 },
    },
  ),
  preset("iced-mocha-latte", "Iced Mocha Latte", "cold", 188, "est", "espresso", true, {
    concentrateMl: 60,
    dairy: { whole: 180 },
    toppings: { cocoaDust: 3, whippedCream: 20 },
  }),
  preset("iced-chocolate", "Iced Chocolate", "cold", 188, "est", "chocolate", true, {
    concentrateMl: 60,
    dairy: { whole: 210 },
  }),
  preset("iced-matcha-latte", "Iced Matcha Latte", "cold", 180, "est", "matcha", true, {
    waterMl: 20,
    concentrateMl: 40,
    dairy: { whole: 200 },
  }),
  preset("ice-blended-mocha", "Ice Blended Mocha", "cold", 176, "est", "espresso", true, {
    waterMl: 30,
    concentrateMl: 30,
    dairy: { whole: 180 },
    toppings: { cocoaDust: 3, whippedCream: 30 },
  }),
  preset("ice-blended-caramel", "Ice Blended Caramel", "cold", 216, "est", "espresso", true, {
    waterMl: 30,
    concentrateMl: 30,
    dairy: { whole: 180 },
    syrups: { caramel: 20 },
    toppings: { caramelDrizzle: 10, whippedCream: 30 },
  }),
  preset("iced-spanish-latte", "Iced Spanish Latte", "cold", 216, "est", "espresso", true, {
    concentrateMl: 60,
    dairy: { whole: 150, condensed: 40 },
  }),
];

const PRESET_BY_ID = new Map(PRESETS.map((p) => [p.id, p]));

export function getPreset(id: string): Preset | undefined {
  return PRESET_BY_ID.get(id);
}

export function defaultRecipe(presetId: string): Recipe {
  const p = getPreset(presetId);
  if (!p) throw new Error(`Unknown preset: ${presetId}`);
  return structuredClone({ baseId: p.id, ...p.defaults });
}

/** Liquid volume in the cup (water + concentrate + dairy + syrups). */
export function liquidMl(recipe: Recipe): number {
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  return recipe.waterMl + recipe.concentrateMl + sum(recipe.dairy) + sum(recipe.syrups);
}

export function syrupTotalMl(recipe: Recipe): number {
  return Object.values(recipe.syrups).reduce((a, b) => a + b, 0);
}
