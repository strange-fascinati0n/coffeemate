// Unit tests for preset defaults and delta pricing.
import { describe, expect, it } from "vitest";
import { vatBreakdown } from "@/lib/vat";
import { defaultRecipe, liquidMl, PRESETS, type Recipe } from "./catalog";
import { priceRecipe, quoteRecipe, roundToPeso } from "./pricing";
import { validateRecipe } from "./recipe";

const latte = () => defaultRecipe("cafe-latte");
const edit = (r: Recipe, fn: (r: Recipe) => void) => {
  const copy = structuredClone(r);
  fn(copy);
  return copy;
};

describe("preset defaults", () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))(
    "%s validates and costs its list price",
    (_name, p) => {
      const recipe = defaultRecipe(p.id);
      expect(validateRecipe(recipe, { level: 1 }).ok).toBe(true);
      expect(priceRecipe(recipe)).toBe(p.priceCentavos);
    },
  );

  it("are realistic sizes (240–360 ml), espresso excepted", () => {
    for (const p of PRESETS) {
      const ml = liquidMl(defaultRecipe(p.id));
      if (p.id === "espresso") expect(ml).toBe(60);
      else {
        expect(ml).toBeGreaterThanOrEqual(240);
        expect(ml).toBeLessThanOrEqual(360);
      }
    }
  });
});

describe("delta pricing", () => {
  it("milk swap: Cafe Latte whole 210 ml → oat 210 ml is ₱153 + 210 × ₱0.25 = ₱205.50 → ₱206", () => {
    const oat = edit(latte(), (r) => {
      r.dairy.whole = 0;
      r.dairy.oat = 210;
    });
    expect(quoteRecipe(oat).deltaCentavos).toBe(5250);
    expect(priceRecipe(oat)).toBe(20_600);
    expect(vatBreakdown(20_600)).toEqual({ vatableSales: 18_393, vat: 2_207 });
  });

  it("charges for additions and credits reductions", () => {
    expect(priceRecipe(edit(latte(), (r) => (r.syrups.caramel = 10)))).toBe(17_300);
    expect(priceRecipe(edit(latte(), (r) => (r.dairy.whole = 150)))).toBe(14_400);
  });

  it("never goes below 60% of the preset price", () => {
    const thin = edit(defaultRecipe("americano"), (r) => {
      r.waterMl = 50;
      r.concentrateMl = 10;
    });
    const q = quoteRecipe(thin);
    expect(q.floored).toBe(true);
    expect(q.unitCentavos).toBe(8_100);
  });

  it("rounds to the nearest whole peso, half up", () => {
    expect(roundToPeso(15_150)).toBe(15_200);
    expect(roundToPeso(15_149)).toBe(15_100);
    expect(priceRecipe(edit(latte(), (r) => (r.dairy.whole = 200)))).toBe(15_200); // ₱151.50
    expect(priceRecipe(edit(latte(), (r) => (r.dairy.coconut = 10)))).toBe(15_700); // ₱156.50
  });
});

describe("premium surcharges", () => {
  it("adds the flat fee once when the preset has none", () => {
    const boba = edit(latte(), (r) => (r.toppings.bobaPearls = 10));
    expect(quoteRecipe(boba).surchargeCentavos).toBe(2_000);
    expect(priceRecipe(boba)).toBe(15_300 + 300 + 2_000);
    const more = edit(latte(), (r) => (r.toppings.bobaPearls = 100));
    expect(quoteRecipe(more).surchargeCentavos).toBe(2_000);
  });

  it("stacks different premium toppings", () => {
    const both = edit(latte(), (r) => {
      r.toppings.bobaPearls = 10;
      r.toppings.chocolateChips = 5;
    });
    expect(quoteRecipe(both).surchargeCentavos).toBe(3_000);
  });
});
