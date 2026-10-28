// Add-on rates in centavos per unit, modelled on CBTL PH, estimated.
import type { ConcentrateKind, DairyKey, FoamKey, SyrupKey, ToppingKey } from "./catalog";

export const WATER_RATE = 0;

export const CONCENTRATE_RATE: Record<ConcentrateKind, number> = {
  espresso: 150,
  decafEspresso: 150,
  brew: 100,
  blackTea: 60,
  greenTea: 60,
  chai: 60,
  herbal: 60,
  matcha: 250,
  chocolate: 100,
};

export const DAIRY_RATE: Record<DairyKey, number> = {
  whole: 15,
  soy: 30,
  coconut: 35,
  oat: 40,
  almond: 40,
  condensed: 25,
};

export const SYRUP_RATE: Record<SyrupKey, number> = {
  vanilla: 200,
  hazelnut: 200,
  caramel: 200,
  brownSugar: 200,
  pumpkinSpice: 250,
};

export const FOAM_RATE: Record<FoamKey, number> = {
  coldFoam: 100,
  espressoFoam: 120,
  pumpkinCream: 150,
};

export const TOPPING_RATE: Record<ToppingKey, number> = {
  cinnamon: 200,
  nutmeg: 200,
  cocoaDust: 300,
  caramelDrizzle: 80,
  whippedCream: 90,
  bobaPearls: 30,
  chocolateChips: 100,
  mapleDrizzle: 100,
};

/** Charged once when the topping is above 0 and the preset's default is 0. */
export const PREMIUM_SURCHARGE: Partial<Record<ToppingKey, number>> = {
  bobaPearls: 2000,
  chocolateChips: 1000,
  mapleDrizzle: 1000,
};

/** A drink never costs less than 60% of its preset price. */
export const PRICE_FLOOR_RATIO = 0.6;
