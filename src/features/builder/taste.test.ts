// Unit tests for the taste-profile invariants.
import { describe, expect, it } from "vitest";
import { DAIRY_KEYS, defaultRecipe, PRESETS, SYRUP_KEYS, type Recipe } from "./catalog";
import { tasteProfile } from "./taste";

const bases = PRESETS.map((p) => defaultRecipe(p.id));
const withChange = (r: Recipe, fn: (r: Recipe) => void) => {
  const c = structuredClone(r);
  fn(c);
  return c;
};

describe("tasteProfile", () => {
  it("stays within 0–100", () => {
    const extreme = withChange(defaultRecipe("cafe-latte"), (r) => {
      r.concentrateMl = 240;
      r.syrups = { vanilla: 30, hazelnut: 30, caramel: 0, pumpkinSpice: 0, brownSugar: 0 };
      r.toppings.cinnamon = 6;
      r.toppings.nutmeg = 6;
    });
    for (const r of [...bases, extreme]) {
      for (const v of Object.values(tasteProfile(r))) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
    }
  });

  it("plain espresso has no sweetness, creaminess or spice", () => {
    expect(tasteProfile(defaultRecipe("espresso"))).toMatchObject({
      sweetness: 0,
      creaminess: 0,
      spice: 0,
    });
  });

  it("adding any syrup never lowers sweetness", () => {
    for (const r of bases) {
      for (const k of SYRUP_KEYS) {
        const more = withChange(r, (x) => (x.syrups[k] += 5));
        expect(tasteProfile(more).sweetness).toBeGreaterThanOrEqual(tasteProfile(r).sweetness);
      }
    }
  });

  it("adding dairy never lowers creaminess and never raises boldness", () => {
    for (const r of bases) {
      for (const k of DAIRY_KEYS) {
        const more = withChange(r, (x) => (x.dairy[k] += 30));
        expect(tasteProfile(more).creaminess).toBeGreaterThanOrEqual(tasteProfile(r).creaminess);
        expect(tasteProfile(more).boldness).toBeLessThanOrEqual(tasteProfile(r).boldness);
      }
    }
  });

  it("adding concentrate never lowers boldness", () => {
    for (const r of bases) {
      const more = withChange(r, (x) => (x.concentrateMl += 30));
      expect(tasteProfile(more).boldness).toBeGreaterThanOrEqual(tasteProfile(r).boldness);
    }
  });

  it("spice rises with pumpkin spice, cinnamon, nutmeg and chai", () => {
    const latte = defaultRecipe("cafe-latte");
    const base = tasteProfile(latte).spice;
    expect(
      tasteProfile(withChange(latte, (r) => (r.syrups.pumpkinSpice = 15))).spice,
    ).toBeGreaterThan(base);
    expect(tasteProfile(withChange(latte, (r) => (r.toppings.cinnamon = 1))).spice).toBeGreaterThan(
      base,
    );
    expect(tasteProfile(withChange(latte, (r) => (r.toppings.nutmeg = 1))).spice).toBeGreaterThan(
      base,
    );
    const chai = defaultRecipe("chai-latte");
    expect(tasteProfile(withChange(chai, (r) => (r.concentrateMl += 30))).spice).toBeGreaterThan(
      tasteProfile(chai).spice,
    );
  });
});
