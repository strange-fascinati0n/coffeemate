// Unit tests for recipe validation, hashing and step state.
import { describe, expect, it } from "vitest";
import { defaultRecipe, emptyRecipe, type Recipe } from "./catalog";
import {
  canAdvance,
  recipeHash,
  recipeSummary,
  salvageRecipe,
  SEQUENCE_ERROR,
  stepState,
  validateRecipe,
} from "./recipe";

const edit = (r: Recipe, fn: (r: Recipe) => void) => {
  const c = structuredClone(r);
  fn(c);
  return c;
};
const latte = () => defaultRecipe("cafe-latte");

describe("validateRecipe", () => {
  it("rejects a cup over 480 ml", () => {
    const full = edit(latte(), (r) => {
      r.waterMl = 200;
      r.dairy.whole = 230;
    });
    expect(validateRecipe(full, { level: 1 })).toMatchObject({ ok: false });
  });

  it("allows exactly 480 ml, ignoring foams and toppings", () => {
    const exact = edit(latte(), (r) => {
      r.waterMl = 200;
      r.dairy.whole = 220;
      r.foams.coldFoam = 40;
      r.toppings.whippedCream = 60;
    });
    expect(validateRecipe(exact, { level: 1 }).ok).toBe(true);
  });

  it("enforces increments and maximums", () => {
    expect(
      validateRecipe(
        edit(latte(), (r) => (r.waterMl = 15)),
        { level: 1 },
      ).ok,
    ).toBe(false);
    expect(
      validateRecipe(
        edit(latte(), (r) => (r.syrups.vanilla = 7)),
        { level: 1 },
      ).ok,
    ).toBe(false);
    expect(
      validateRecipe(
        edit(latte(), (r) => (r.syrups.vanilla = 35)),
        { level: 1 },
      ).ok,
    ).toBe(false);
    expect(
      validateRecipe(
        edit(latte(), (r) => (r.toppings.bobaPearls = 15)),
        { level: 1 },
      ).ok,
    ).toBe(false);
    expect(
      validateRecipe(
        edit(latte(), (r) => (r.toppings.cinnamon = 7)),
        { level: 1 },
      ).ok,
    ).toBe(false);
  });

  it("caps all syrups together at 60 ml", () => {
    const sweet = edit(
      latte(),
      (r) => (r.syrups = { vanilla: 30, hazelnut: 30, caramel: 5, pumpkinSpice: 0, brownSugar: 0 }),
    );
    const check = validateRecipe(sweet, { level: 1 });
    expect(check.ok).toBe(false);
  });

  it("sequence rule: add-ons need 60 ml of base first", () => {
    const early = edit(emptyRecipe("cafe-latte"), (r) => {
      r.concentrateMl = 30;
      r.waterMl = 20;
      r.dairy.oat = 100;
    });
    expect(validateRecipe(early, { level: 1 })).toEqual({ ok: false, errors: [SEQUENCE_ERROR] });
  });

  it("sequence rule: espresso and matcha need 30 ml of concentrate", () => {
    const watery = edit(emptyRecipe("cafe-latte"), (r) => {
      r.waterMl = 60;
      r.concentrateMl = 20;
      r.syrups.vanilla = 5;
    });
    expect(validateRecipe(watery, { level: 1 })).toEqual({ ok: false, errors: [SEQUENCE_ERROR] });
    const tea = edit(emptyRecipe("english-breakfast"), (r) => {
      r.waterMl = 50;
      r.concentrateMl = 10;
      r.dairy.whole = 50;
    });
    expect(validateRecipe(tea, { level: 1 }).ok).toBe(true);
  });

  it("rejects level-locked items until the level allows them", () => {
    const maple = edit(latte(), (r) => (r.toppings.mapleDrizzle = 5));
    expect(validateRecipe(maple, { level: 2 }).ok).toBe(false);
    expect(validateRecipe(maple, { level: 3 }).ok).toBe(true);
    const pumpkin = edit(latte(), (r) => (r.foams.pumpkinCream = 10));
    expect(validateRecipe(pumpkin, { level: 6 }).ok).toBe(false);
    expect(validateRecipe(pumpkin, { level: 7 }).ok).toBe(true);
  });

  it("rejects unknown bases and junk input", () => {
    expect(
      validateRecipe(
        edit(latte(), (r) => (r.baseId = "unicorn-frappe")),
        { level: 1 },
      ).ok,
    ).toBe(false);
    expect(validateRecipe({ hello: "world" }, { level: 1 }).ok).toBe(false);
  });
});

describe("recipeHash", () => {
  it("is the same for the same recipe with a different key order", () => {
    const a = latte();
    const b = {
      toppings: { ...a.toppings },
      foams: { ...a.foams },
      syrups: { ...a.syrups },
      dairy: Object.fromEntries(Object.entries(a.dairy).reverse()),
      concentrateMl: a.concentrateMl,
      waterMl: a.waterMl,
      baseId: a.baseId,
    } as Recipe;
    expect(recipeHash(b)).toBe(recipeHash(a));
  });

  it("changes when any amount changes", () => {
    expect(recipeHash(edit(latte(), (r) => (r.syrups.vanilla = 5)))).not.toBe(recipeHash(latte()));
  });
});

describe("stepState", () => {
  it("locks steps 2–5 until a base is picked", () => {
    const s = stepState(null, 1, 1);
    expect(s.map((x) => x.status)).toEqual(["active", "locked", "locked", "locked", "locked"]);
    expect(s[1]!.lockedHint).toBe("Finish step 1 first");
  });

  it("opens steps in order as the user moves on", () => {
    const s = stepState(latte(), 3, 3);
    expect(s.map((x) => x.status)).toEqual(["done", "done", "active", "locked", "locked"]);
    expect(s[3]!.lockedHint).toBe("Finish step 3 first");
  });

  it("re-locks steps 3+ when step 2 becomes invalid", () => {
    const broken = edit(latte(), (r) => {
      r.concentrateMl = 10;
      r.waterMl = 0;
    });
    const s = stepState(broken, 2, 5);
    expect(s.map((x) => x.status)).toEqual(["done", "active", "locked", "locked", "locked"]);
    expect(s[2]!.lockedHint).toBe("Finish step 2 first");
  });

  it("Next needs a base on step 1 and the base minimum on step 2; 3–5 allow zero", () => {
    expect(canAdvance(null, 1)).toBe(false);
    expect(canAdvance(emptyRecipe("cafe-latte"), 2)).toBe(false);
    const poured = edit(emptyRecipe("cafe-latte"), (r) => (r.concentrateMl = 60));
    expect(canAdvance(poured, 2)).toBe(true);
    expect(canAdvance(poured, 4)).toBe(true);
  });
});

describe("salvageRecipe and summary", () => {
  it("keeps valid parts and drops removed or invalid ones", () => {
    const stored = { ...latte(), syrups: { vanilla: 10, unicornDust: 5 }, waterMl: 13 };
    const r = salvageRecipe(stored, 1)!;
    expect(r.syrups.vanilla).toBe(10);
    expect(r.waterMl).toBe(0);
    expect(salvageRecipe({ ...latte(), baseId: "gone" }, 1)).toBeNull();
  });

  it("summarises the main ingredients", () => {
    expect(recipeSummary(latte())).toBe("60 ml espresso · 210 ml whole milk");
  });
});
