// Unit tests for levels, EXP, Beans, level discount and badges.
import { describe, expect, it } from "vitest";
import { defaultRecipe, type Recipe } from "@/features/builder/catalog";
import { nutritionRaw } from "@/features/builder/nutrition";
import { levelDiscountPercent, levelForExp } from "./levels";
import {
  badgesForCreation,
  badgesForOrder,
  beansEarned,
  clampBeans,
  expForOrder,
  isKeto,
  levelDiscountCentavos,
  maxSpendableBeans,
} from "./service";

const edit = (r: Recipe, fn: (r: Recipe) => void) => {
  const c = structuredClone(r);
  fn(c);
  return c;
};

describe("levelForExp", () => {
  it.each([
    [0, 1, "Home Brewer"],
    [99, 1, "Home Brewer"],
    [100, 2, "Kitchen Brewer"],
    [449, 3, "Café Regular"],
    [700, 5, "Artisan Barista"],
    [2699, 9, "Head Barista"],
    [2700, 10, "Coffee Mastermind"],
    [99999, 10, "Coffee Mastermind"],
  ])("%i EXP → Level %i %s", (exp, level, title) => {
    expect(levelForExp(exp)).toMatchObject({ level, title });
  });

  it("reports progress and EXP to next", () => {
    expect(levelForExp(175)).toMatchObject({ progress: 0.5, expToNext: 75, nextExp: 250 });
  });

  it("max level has no next level", () => {
    expect(levelForExp(3000)).toMatchObject({ nextExp: null, expToNext: null, progress: 1 });
  });

  it("treats negative EXP as 0", () => {
    expect(levelForExp(-5).level).toBe(1);
  });
});

describe("EXP and Beans", () => {
  it("EXP: 50 per drink plus 1 per ₱10 (floor)", () => {
    expect(expForOrder(1, 15_300)).toBe(65);
    expect(expForOrder(3, 59_999)).toBe(150 + 59);
    expect(expForOrder(2, 999)).toBe(100);
  });

  it("Beans earned: 1 per ₱10 actually paid, 0 when paid fully in Beans", () => {
    expect(beansEarned(15_300)).toBe(15);
    expect(beansEarned(999)).toBe(0);
    expect(beansEarned(0)).toBe(0);
  });

  it("Beans spendable: half the amount due, 10-Bean steps, within the balance", () => {
    expect(maxSpendableBeans(15_300, 1000)).toBe(150); // ₱76.50 → 153 beans → 150
    expect(maxSpendableBeans(15_300, 100)).toBe(100);
    expect(maxSpendableBeans(15_300, 95)).toBe(90);
    expect(maxSpendableBeans(1_000, 500)).toBe(10);
    expect(maxSpendableBeans(900, 500)).toBe(0);
    expect(maxSpendableBeans(15_300, 0)).toBe(0);
  });

  it("clampBeans snaps to steps and the cap", () => {
    expect(clampBeans(47, 150)).toBe(40);
    expect(clampBeans(500, 150)).toBe(150);
    expect(clampBeans(-10, 150)).toBe(0);
  });
});

describe("level discount", () => {
  it("is 0 below Level 5, 3% from 5, 7% from 10 (not stacked)", () => {
    expect(levelDiscountPercent(4)).toBe(0);
    expect(levelDiscountPercent(5)).toBe(3);
    expect(levelDiscountPercent(9)).toBe(3);
    expect(levelDiscountPercent(10)).toBe(7);
  });

  it("rounds half up to the centavo", () => {
    expect(levelDiscountCentavos(15_300, 5)).toBe(459);
    expect(levelDiscountCentavos(15_350, 5)).toBe(461); // 460.5
    expect(levelDiscountCentavos(15_300, 10)).toBe(1_071);
    expect(levelDiscountCentavos(15_300, 1)).toBe(0);
  });
});

describe("badges", () => {
  const latte = defaultRecipe("cafe-latte");
  const none = new Set<string>();

  it("Mad Chemist needs all 5 syrups at 5 ml or more", () => {
    const four = edit(
      latte,
      (r) => (r.syrups = { vanilla: 5, hazelnut: 5, caramel: 5, pumpkinSpice: 5, brownSugar: 0 }),
    );
    const five = edit(four, (r) => (r.syrups.brownSugar = 5));
    expect(badgesForCreation({ recipe: four, activeCreationCount: 1, owned: none })).toEqual([]);
    expect(badgesForCreation({ recipe: five, activeCreationCount: 1, owned: none })).toEqual([
      "mad_chemist",
    ]);
  });

  it("Autumn Purist needs Pumpkin Spice and a dash of cinnamon", () => {
    const pumpkin = edit(latte, (r) => (r.syrups.pumpkinSpice = 10));
    expect(badgesForCreation({ recipe: pumpkin, activeCreationCount: 1, owned: none })).toEqual([]);
    const purist = edit(pumpkin, (r) => (r.toppings.cinnamon = 1));
    expect(badgesForCreation({ recipe: purist, activeCreationCount: 1, owned: none })).toEqual([
      "autumn_purist",
    ]);
  });

  it("Keto King: 0.0 g displayed sugar and at least 120 ml", () => {
    const keto = edit(defaultRecipe("americano"), (r) => (r.toppings.cinnamon = 1));
    expect(isKeto(keto, nutritionRaw(keto).sugarG)).toBe(true); // 0.011 g rounds to 0.0
    expect(isKeto(defaultRecipe("espresso"), 0)).toBe(false); // only 60 ml
    expect(isKeto(latte, nutritionRaw(latte).sugarG)).toBe(false);
    expect(isKeto(keto, 0.05)).toBe(false); // shows 0.1 g (half up)
    expect(isKeto(keto, 0.04)).toBe(true);
  });

  it("order badges: First Sip, Bean Counter, never re-awarded", () => {
    const drinks = [{ recipe: latte, sugarG: 10.6 }];
    expect(badgesForOrder({ drinks, isFirstOrder: true, beansSpent: 0, owned: none })).toEqual([
      "first_sip",
    ]);
    expect(badgesForOrder({ drinks, isFirstOrder: false, beansSpent: 20, owned: none })).toEqual([
      "bean_counter",
    ]);
    expect(
      badgesForOrder({
        drinks,
        isFirstOrder: true,
        beansSpent: 20,
        owned: new Set(["first_sip", "bean_counter"]),
      }),
    ).toEqual([]);
  });

  it("Recipe Collector at 5 creations", () => {
    expect(badgesForCreation({ recipe: latte, activeCreationCount: 4, owned: none })).toEqual([]);
    expect(badgesForCreation({ recipe: latte, activeCreationCount: 5, owned: none })).toEqual([
      "recipe_collector",
    ]);
  });
});
