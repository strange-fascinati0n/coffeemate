// Unit tests for the nutrition estimate.
import { describe, expect, it } from "vitest";
import { defaultRecipe } from "./catalog";
import { nutrition, nutritionRaw, sumMacros } from "./nutrition";

describe("nutrition", () => {
  it("sums ingredients: Cafe Latte", () => {
    const m = nutrition(defaultRecipe("cafe-latte"));
    expect(m.kcal).toBe(134); // 60 × 0.09 + 210 × 0.61 = 133.5
    expect(m.sugarG).toBe(10.6); // 210 × 0.0505
    expect(m.caffeineMg).toBe(126); // 60 × 2.1
  });

  it("decaf and herbal drinks have little or no caffeine", () => {
    expect(nutrition(defaultRecipe("decaf-latte")).caffeineMg).toBe(6);
    expect(nutrition(defaultRecipe("lemon-chamomile")).caffeineMg).toBe(0);
    expect(nutrition(defaultRecipe("double-chocolate")).caffeineMg).toBe(0);
  });

  it("keto case: americano with almond milk shows 0.0 g sugar", () => {
    const r = defaultRecipe("americano");
    r.waterMl = 180;
    r.dairy.almond = 60;
    expect(nutritionRaw(r).sugarG).toBe(0);
    expect(nutrition(r).sugarG).toBe(0);
  });

  it("a dash of cinnamon keeps sugar displaying 0.0 g", () => {
    const r = defaultRecipe("americano");
    r.toppings.cinnamon = 1;
    expect(nutritionRaw(r).sugarG).toBeGreaterThan(0);
    expect(nutrition(r).sugarG).toBe(0);
  });

  it("condensed milk and syrups carry real sugar", () => {
    const r = defaultRecipe("iced-spanish-latte");
    expect(nutrition(r).sugarG).toBeGreaterThan(30);
  });

  it("totals multiply by quantity", () => {
    const m = nutrition(defaultRecipe("espresso"));
    expect(sumMacros([{ macros: m, quantity: 3 }]).caffeineMg).toBe(378);
  });
});
