// Pure Barista Table rules: what can be added, how much, pour timing.
import { UNLOCK_LEVEL } from "@/features/rewards/levels";
import {
  CONCENTRATE_KINDS,
  CONCENTRATE_LIMITS,
  CONCENTRATE_META,
  CUP_CAPACITY_ML,
  DAIRY_KEYS,
  DAIRY_META,
  FOAM_KEYS,
  FOAM_META,
  getPreset,
  liquidMl,
  SHOT_ML,
  SYRUP_KEYS,
  SYRUP_META,
  SYRUP_TOTAL_MAX,
  syrupTotalMl,
  TOPPING_KEYS,
  TOPPING_META,
  WATER_META,
  type ConcentrateKind,
  type DairyKey,
  type FoamKey,
  type Preset,
  type Recipe,
  type SyrupKey,
  type ToppingKey,
  type Unit,
} from "./catalog";
import { baseIsPoured } from "./recipe";

// ---- Items -------------------------------------------------------------------

export type StationItem =
  | { group: "water" }
  | { group: "concentrate" }
  | { group: "dairy"; key: DairyKey }
  | { group: "syrup"; key: SyrupKey }
  | { group: "foam"; key: FoamKey }
  | { group: "topping"; key: ToppingKey };

export type ItemMeta = { label: string; unit: Unit; step: number; max: number };

/** Every item the station can add, in shelf order. */
export const ALL_ITEMS: StationItem[] = [
  { group: "water" },
  { group: "concentrate" },
  ...DAIRY_KEYS.map((key) => ({ group: "dairy" as const, key })),
  ...SYRUP_KEYS.map((key) => ({ group: "syrup" as const, key })),
  ...FOAM_KEYS.map((key) => ({ group: "foam" as const, key })),
  ...TOPPING_KEYS.map((key) => ({ group: "topping" as const, key })),
];

export function itemId(item: StationItem): string {
  return "key" in item ? `${item.group}:${item.key}` : item.group;
}

/** Iced drinks are made with cold water, everything else with hot. */
export function waterLabel(preset?: Preset): "Hot water" | "Cold water" {
  return preset?.iced ? "Cold water" : "Hot water";
}

export function itemMeta(item: StationItem, preset?: Preset): ItemMeta {
  switch (item.group) {
    case "water":
      return { label: waterLabel(preset), unit: "ml", step: WATER_META.step, max: WATER_META.max };
    case "concentrate":
      return {
        label: preset ? CONCENTRATE_META[preset.concentrate].label : "Concentrate",
        unit: "ml",
        step: CONCENTRATE_LIMITS.step,
        max: CONCENTRATE_LIMITS.max,
      };
    case "dairy":
      return { ...DAIRY_META[item.key] };
    case "syrup":
      return { ...SYRUP_META[item.key], label: `${SYRUP_META[item.key].label} syrup` };
    case "foam":
      return { ...FOAM_META[item.key] };
    case "topping":
      return { ...TOPPING_META[item.key] };
  }
}

export function itemAmount(recipe: Recipe, item: StationItem): number {
  switch (item.group) {
    case "water":
      return recipe.waterMl;
    case "concentrate":
      return recipe.concentrateMl;
    case "dairy":
      return recipe.dairy[item.key];
    case "syrup":
      return recipe.syrups[item.key];
    case "foam":
      return recipe.foams[item.key];
    case "topping":
      return recipe.toppings[item.key];
  }
}

/** Writes one amount into a recipe in place (used inside `update()`). */
export function writeAmount(recipe: Recipe, item: StationItem, value: number): void {
  switch (item.group) {
    case "water":
      recipe.waterMl = value;
      return;
    case "concentrate":
      recipe.concentrateMl = value;
      return;
    case "dairy":
      recipe.dairy[item.key] = value;
      return;
    case "syrup":
      recipe.syrups[item.key] = value;
      return;
    case "foam":
      recipe.foams[item.key] = value;
      return;
    case "topping":
      recipe.toppings[item.key] = value;
      return;
  }
}

/** Liquids fill the 480 ml cup; foams and toppings don't. */
export function isLiquid(item: StationItem): boolean {
  return (
    item.group === "water" ||
    item.group === "concentrate" ||
    item.group === "dairy" ||
    item.group === "syrup"
  );
}

/** Anything that needs the base poured first. */
export function isAddOn(item: StationItem): boolean {
  return (
    item.group === "dairy" ||
    item.group === "syrup" ||
    item.group === "foam" ||
    item.group === "topping"
  );
}

export function lockedLevel(item: StationItem): number | null {
  if (item.group === "topping" && item.key === "mapleDrizzle") return UNLOCK_LEVEL.mapleDrizzle;
  if (item.group === "foam" && item.key === "pumpkinCream") return UNLOCK_LEVEL.pumpkinCream;
  return null;
}

/** "10 ml", "5 g", "1 dash", "2 dashes". */
export function amountText(amount: number, unit: Unit): string {
  if (unit === "dash") return `${amount} ${amount === 1 ? "dash" : "dashes"}`;
  return `${amount} ${unit}`;
}

// ---- Amounts -----------------------------------------------------------------

/** Highest value this item may reach right now (its max, cup space, syrup total). */
export function ceilingFor(recipe: Recipe, item: StationItem): number {
  const meta = itemMeta(item, getPreset(recipe.baseId));
  const current = itemAmount(recipe, item);
  let ceiling = meta.max;
  if (isLiquid(item)) ceiling = Math.min(ceiling, current + (CUP_CAPACITY_ML - liquidMl(recipe)));
  if (item.group === "syrup")
    ceiling = Math.min(ceiling, current + (SYRUP_TOTAL_MAX - syrupTotalMl(recipe)));
  return Math.max(current, ceiling);
}

/** The step one tap adds: a full 30 ml shot for espresso kinds, otherwise the catalog step. */
export function tapStep(recipe: Recipe, item: StationItem): number {
  const preset = getPreset(recipe.baseId);
  if (item.group === "concentrate" && preset && CONCENTRATE_META[preset.concentrate].shots)
    return SHOT_ML;
  return itemMeta(item, preset).step;
}

/**
 * The next valid amount after one tap (or one pour step when `tap` is false):
 * always a multiple of the catalog step, never above the ceiling.
 */
export function nextAmount(
  recipe: Recipe,
  item: StationItem,
  opts: { tap?: boolean } = {},
): number {
  const meta = itemMeta(item, getPreset(recipe.baseId));
  const current = itemAmount(recipe, item);
  const add = opts.tap ? tapStep(recipe, item) : meta.step;
  const ceiling = ceilingFor(recipe, item);
  const target = Math.min(current + add, ceiling);
  const snapped = Math.floor(target / meta.step) * meta.step;
  return Math.max(current, Math.min(snapped, meta.max));
}

// ---- Rules and messages ------------------------------------------------------

export type AddCode =
  | "no-drink"
  | "locked"
  | "empty-cup"
  | "partly-poured"
  | "weak-base"
  | "hopper-empty"
  | "item-max"
  | "syrup-total"
  | "cup-full";

export type AddCheck = { ok: true } | { ok: false; code: AddCode; message: string };

const fail = (code: AddCode, message: string): AddCheck => ({ ok: false, code, message });

/** Why the base isn't poured yet, or null when it is. */
export function baseProblem(recipe: Recipe, itemLabel: string): AddCheck | null {
  if (baseIsPoured(recipe)) return null;
  const base = recipe.waterMl + recipe.concentrateMl;
  if (base === 0) return fail("empty-cup", `${itemLabel} on an empty cup? Brew your base first!`);
  if (base < 60) return fail("partly-poured", "Almost there. The base needs at least 60 ml first.");
  const preset = getPreset(recipe.baseId)!;
  return fail(
    "weak-base",
    `Give it at least 30 ml of ${CONCENTRATE_META[preset.concentrate].label} first.`,
  );
}

/** One rule for every add: drags, taps, holds and keyboard. */
export function canAdd(
  recipe: Recipe | null,
  item: StationItem,
  ctx: { level: number; loaded: boolean },
): AddCheck {
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  if (!recipe || !preset) return fail("no-drink", "Pick a drink to start");
  const meta = itemMeta(item, preset);

  const lock = lockedLevel(item);
  if (lock !== null && ctx.level < lock) return fail("locked", `Unlocks at Level ${lock}`);

  if (isAddOn(item)) {
    const problem = baseProblem(recipe, meta.label);
    if (problem) return problem;
  }
  if (item.group === "concentrate" && !ctx.loaded)
    return fail("hopper-empty", "Load the hopper first.");

  const current = itemAmount(recipe, item);
  if (nextAmount(recipe, item) > current) return { ok: true };
  if (current >= meta.max) {
    const unit = meta.unit === "dash" ? "dashes" : meta.unit;
    return fail(
      "item-max",
      `That's the most ${meta.label.toLowerCase()} allowed (${meta.max} ${unit}).`,
    );
  }
  if (item.group === "syrup" && syrupTotalMl(recipe) >= SYRUP_TOTAL_MAX) {
    return fail("syrup-total", `Syrups max out at ${SYRUP_TOTAL_MAX} ml.`);
  }
  return fail("cup-full", `The cup is full (${CUP_CAPACITY_ML} ml).`);
}

/** Lab groups after Extraction are disabled until the base is poured (same rule as the station). */
export function addOnsLocked(recipe: Recipe | null): boolean {
  return !recipe || !baseIsPoured(recipe);
}

/** Screen-reader line after an add. */
export function addedMessage(recipe: Recipe, item: StationItem, added: number): string {
  const meta = itemMeta(item, getPreset(recipe.baseId));
  return `Added ${amountText(added, meta.unit)} ${meta.label.toLowerCase()}. Cup ${liquidMl(recipe)} of ${CUP_CAPACITY_ML} ml.`;
}

/** Cup has any liquid or add-on (changing the drink then needs a confirm). */
export function hasContent(recipe: Recipe | null): boolean {
  if (!recipe) return false;
  return (
    liquidMl(recipe) > 0 ||
    Object.values(recipe.foams).some((v) => v > 0) ||
    Object.values(recipe.toppings).some((v) => v > 0)
  );
}

// ---- Pour timing -------------------------------------------------------------

/** Milliseconds per pour step while holding; capped so no item takes more than ~8 s to max. */
export const POUR_MS = {
  hold: 300,
  liquid: 250,
  syrup: 400,
  foam: 400,
  gram: 300,
  dash: 350,
  maxSeconds: 8,
} as const;

export function pourInterval(item: StationItem): number {
  const meta = itemMeta(item);
  let base: number;
  if (item.group === "syrup") base = POUR_MS.syrup;
  else if (item.group === "foam") base = POUR_MS.foam;
  else if (meta.unit === "dash") base = POUR_MS.dash;
  else if (meta.unit === "g") base = POUR_MS.gram;
  else base = POUR_MS.liquid;
  const stepsToMax = meta.max / meta.step;
  return Math.min(base, Math.floor((POUR_MS.maxSeconds * 1000) / stepsToMax));
}

/** Steps due after `elapsedMs` of continuous pouring, independent of frame rate. */
export function stepsForElapsed(elapsedMs: number, intervalMs: number): number {
  if (elapsedMs <= 0 || intervalMs <= 0) return 0;
  return Math.floor(elapsedMs / intervalMs);
}

// ---- Pantry and hopper ------------------------------------------------------

export type PantryItem = {
  kind: ConcentrateKind;
  label: string;
  vessel: "bag" | "jar" | "tin" | "box";
};

export const PANTRY: Record<ConcentrateKind, PantryItem> = {
  espresso: { kind: "espresso", label: "Arabica beans", vessel: "bag" },
  decafEspresso: { kind: "decafEspresso", label: "Decaf beans", vessel: "bag" },
  brew: { kind: "brew", label: "Cold-brew grounds", vessel: "bag" },
  blackTea: { kind: "blackTea", label: "Black tea", vessel: "box" },
  greenTea: { kind: "greenTea", label: "Green tea", vessel: "box" },
  chai: { kind: "chai", label: "Chai", vessel: "jar" },
  herbal: { kind: "herbal", label: "Herbal tea", vessel: "box" },
  matcha: { kind: "matcha", label: "Matcha tin", vessel: "tin" },
  chocolate: { kind: "chocolate", label: "Chocolate base", vessel: "jar" },
};

export function ingredientForConcentrate(kind: ConcentrateKind): PantryItem {
  return PANTRY[kind];
}

/** All nine pantry items, the chosen drink's one first. */
export function sortedPantry(first: ConcentrateKind | null): PantryItem[] {
  const all = CONCENTRATE_KINDS.map((k) => PANTRY[k]);
  if (!first) return all;
  return [PANTRY[first], ...all.filter((p) => p.kind !== first)];
}

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

/** Dropping a pantry item on the hopper: right one loads it, wrong one explains. */
export function hopperCheck(preset: Preset, dropped: ConcentrateKind): AddCheck {
  if (dropped === preset.concentrate) return { ok: true };
  const need = PANTRY[preset.concentrate].label;
  return fail(
    "hopper-empty",
    `Those are ${PANTRY[dropped].label}, but ${article(preset.name)} ${preset.name} needs ${need}.`,
  );
}

// ---- Progress rail ------------------------------------------------------------

export type StageId = "drink" | "extraction" | "milk" | "flavour" | "toppings";
export type StageStatus = "done" | "ready" | "locked";
export type Stage = { id: StageId; n: number; label: string; status: StageStatus };

export const STAGES: { id: StageId; label: string }[] = [
  { id: "drink", label: "Drink" },
  { id: "extraction", label: "Extraction" },
  { id: "milk", label: "Milk" },
  { id: "flavour", label: "Flavour" },
  { id: "toppings", label: "Toppings" },
];

export function stageRail(recipe: Recipe | null): Stage[] {
  const chosen = !!recipe && !!getPreset(recipe.baseId);
  const poured = chosen && baseIsPoured(recipe!);
  const has = (o: Record<string, number>) => Object.values(o).some((v) => v > 0);
  return STAGES.map((s, i) => {
    let status: StageStatus;
    if (s.id === "drink") status = chosen ? "done" : "ready";
    else if (s.id === "extraction") status = !chosen ? "locked" : poured ? "done" : "ready";
    else if (!poured) status = "locked";
    else {
      const r = recipe!;
      const done =
        s.id === "milk"
          ? has(r.dairy)
          : s.id === "flavour"
            ? has(r.syrups)
            : has(r.foams) || has(r.toppings);
      status = done ? "done" : "ready";
    }
    return { id: s.id, n: i + 1, label: s.label, status };
  });
}

// ---- Machine display -----------------------------------------------------------

export type MachineMode = "off" | "load" | "ready" | "pouring" | "done";

/** The coffee machine's screen: one status line per state. */
export function machineStatus(
  recipe: Recipe | null,
  opts: { loaded: boolean; pouring: "water" | "concentrate" | null },
): { mode: MachineMode; text: string } {
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  if (!recipe || !preset) return { mode: "off", text: "Pick a drink" };
  const label = CONCENTRATE_META[preset.concentrate].label;
  if (opts.pouring === "water") return { mode: "pouring", text: `${waterLabel(preset)}…` };
  if (opts.pouring === "concentrate")
    return { mode: "pouring", text: `Pouring ${label.toLowerCase()}…` };
  if (baseIsPoured(recipe)) return { mode: "done", text: "Base done ✓" };
  if (!opts.loaded) return { mode: "load", text: "Load the hopper" };
  return { mode: "ready", text: `Ready · ${label}` };
}
