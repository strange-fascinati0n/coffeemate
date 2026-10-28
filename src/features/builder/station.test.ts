// Unit tests for the Barista Table rules, amounts, timing and rail.
import { describe, expect, it } from "vitest";
import {
  CONCENTRATE_KINDS,
  defaultRecipe,
  emptyRecipe,
  getPreset,
  liquidMl,
  type Recipe,
} from "./catalog";
import { validateRecipe } from "./recipe";
import {
  addedMessage,
  addOnsLocked,
  ALL_ITEMS,
  canAdd,
  hasContent,
  hopperCheck,
  ingredientForConcentrate,
  itemAmount,
  itemMeta,
  machineStatus,
  nextAmount,
  pourInterval,
  sortedPantry,
  stageRail,
  stepsForElapsed,
  writeAmount,
  type StationItem,
} from "./station";

const ctx = { level: 1, loaded: true };
const empty = () => emptyRecipe("cafe-latte");
const edit = (r: Recipe, fn: (r: Recipe) => void) => {
  const c = structuredClone(r);
  fn(c);
  return c;
};
const milk: StationItem = { group: "dairy", key: "whole" };
const cinnamon: StationItem = { group: "topping", key: "cinnamon" };
const vanilla: StationItem = { group: "syrup", key: "vanilla" };

describe("canAdd: case table", () => {
  it("no drink", () => {
    expect(canAdd(null, milk, ctx)).toEqual({
      ok: false,
      code: "no-drink",
      message: "Pick a drink to start",
    });
  });

  it.each([
    [milk, "Whole milk on an empty cup? Brew your base first!"],
    [vanilla, "Vanilla syrup on an empty cup? Brew your base first!"],
    [cinnamon, "Cinnamon on an empty cup? Brew your base first!"],
    [
      { group: "foam", key: "coldFoam" } as StationItem,
      "Cold Foam on an empty cup? Brew your base first!",
    ],
  ])("empty cup: %o", (item, message) => {
    expect(canAdd(empty(), item, ctx)).toEqual({ ok: false, code: "empty-cup", message });
  });

  it("base partly poured", () => {
    const r = edit(empty(), (x) => (x.concentrateMl = 30));
    expect(canAdd(r, milk, ctx)).toEqual({
      ok: false,
      code: "partly-poured",
      message: "Almost there. The base needs at least 60 ml first.",
    });
  });

  it("strong base under 30 ml concentrate", () => {
    const r = edit(empty(), (x) => {
      x.waterMl = 60;
      x.concentrateMl = 20;
    });
    expect(canAdd(r, milk, ctx)).toMatchObject({
      code: "weak-base",
      message: "Give it at least 30 ml of Espresso first.",
    });
    const matcha = edit(emptyRecipe("matcha-latte"), (x) => (x.waterMl = 80));
    expect(canAdd(matcha, cinnamon, ctx)).toMatchObject({
      message: "Give it at least 30 ml of Matcha base first.",
    });
  });

  it("concentrate needs the hopper loaded; water doesn't", () => {
    expect(canAdd(empty(), { group: "concentrate" }, { level: 1, loaded: false })).toEqual({
      ok: false,
      code: "hopper-empty",
      message: "Load the hopper first.",
    });
    expect(canAdd(empty(), { group: "water" }, { level: 1, loaded: false })).toEqual({ ok: true });
  });

  it("wrong ingredient in the hopper", () => {
    const latte = getPreset("cafe-latte")!;
    expect(hopperCheck(latte, "decafEspresso")).toMatchObject({
      ok: false,
      message: "Those are Decaf beans, but a Cafe Latte needs Arabica beans.",
    });
    expect(hopperCheck(getPreset("iced-matcha-latte")!, "espresso")).toMatchObject({
      message: "Those are Arabica beans, but an Iced Matcha Latte needs Matcha tin.",
    });
    expect(hopperCheck(latte, "espresso")).toEqual({ ok: true });
  });

  it("cup full at 480 ml", () => {
    const full = edit(defaultRecipe("cafe-latte"), (x) => {
      x.waterMl = 210; // 60 + 210 + 210 = 480
    });
    expect(liquidMl(full)).toBe(480);
    expect(canAdd(full, milk, ctx)).toEqual({
      ok: false,
      code: "cup-full",
      message: "The cup is full (480 ml).",
    });
    expect(canAdd(full, cinnamon, ctx)).toEqual({ ok: true }); // toppings don't fill the cup
  });

  it("syrup total 60 ml", () => {
    const r = edit(defaultRecipe("cafe-latte"), (x) => {
      x.syrups.vanilla = 30;
      x.syrups.hazelnut = 30;
    });
    expect(canAdd(r, { group: "syrup", key: "caramel" }, ctx)).toEqual({
      ok: false,
      code: "syrup-total",
      message: "Syrups max out at 60 ml.",
    });
  });

  it("item at its own max", () => {
    const r = edit(defaultRecipe("cafe-latte"), (x) => (x.toppings.cinnamon = 6));
    expect(canAdd(r, cinnamon, ctx)).toEqual({
      ok: false,
      code: "item-max",
      message: "That's the most cinnamon allowed (6 dashes).",
    });
    const v = edit(defaultRecipe("cafe-latte"), (x) => (x.syrups.vanilla = 30));
    expect(canAdd(v, vanilla, ctx)).toMatchObject({
      message: "That's the most vanilla syrup allowed (30 ml).",
    });
  });

  it("level lock", () => {
    const r = defaultRecipe("cafe-latte");
    expect(canAdd(r, { group: "topping", key: "mapleDrizzle" }, ctx)).toEqual({
      ok: false,
      code: "locked",
      message: "Unlocks at Level 3",
    });
    expect(canAdd(r, { group: "foam", key: "pumpkinCream" }, { level: 7, loaded: true })).toEqual({
      ok: true,
    });
  });

  it("ok for a valid add", () => {
    expect(canAdd(defaultRecipe("cafe-latte"), milk, ctx)).toEqual({ ok: true });
  });
});

describe("nextAmount", () => {
  it("a tap on an espresso-kind concentrate adds a 30 ml shot, others 10 ml", () => {
    expect(nextAmount(empty(), { group: "concentrate" }, { tap: true })).toBe(30);
    expect(nextAmount(emptyRecipe("decaf-latte"), { group: "concentrate" }, { tap: true })).toBe(
      30,
    );
    expect(nextAmount(emptyRecipe("chai-latte"), { group: "concentrate" }, { tap: true })).toBe(10);
    expect(nextAmount(empty(), { group: "concentrate" })).toBe(10); // a pour step
  });

  it("stays on the catalog step and inside [0, min(max, ceiling)] for every item", () => {
    const base = edit(emptyRecipe("cafe-latte"), (x) => (x.concentrateMl = 60));
    for (const item of ALL_ITEMS) {
      const meta = itemMeta(item);
      let r = structuredClone(base);
      for (let i = 0; i < 80; i++) {
        const v = nextAmount(r, item, { tap: i % 3 === 0 });
        expect(v % meta.step).toBe(0);
        expect(v).toBeGreaterThanOrEqual(itemAmount(r, item));
        expect(v).toBeLessThanOrEqual(meta.max);
        r = edit(r, (x) => writeAmount(x, item, v));
        expect(liquidMl(r)).toBeLessThanOrEqual(480);
      }
    }
  });

  it("never produces a recipe the server rejects", () => {
    const presets = [
      "cafe-latte",
      "iced-matcha-latte",
      "chai-latte",
      "cold-brew",
      "double-chocolate",
    ];
    for (const id of presets) {
      let r = emptyRecipe(id);
      const order = [
        { group: "water" } as StationItem,
        { group: "concentrate" } as StationItem,
        ...ALL_ITEMS,
      ];
      for (let round = 0; round < 6; round++) {
        for (const item of order) {
          if (!canAdd(r, item, { level: 10, loaded: true }).ok) continue;
          const v = nextAmount(r, item, { tap: round % 2 === 0 });
          r = edit(r, (x) => writeAmount(x, item, v));
          expect(validateRecipe(r, { level: 10 })).toMatchObject({ ok: true });
        }
      }
    }
  });
});

describe("pour timing", () => {
  it("gives the same total whatever the frame rate", () => {
    for (const calls of [10, 60, 240]) {
      let applied = 0;
      for (let i = 1; i <= calls; i++) {
        const due = stepsForElapsed((1000 * i) / calls, 250);
        applied += due - applied;
      }
      expect(applied).toBe(4);
    }
    expect(stepsForElapsed(0, 250)).toBe(0);
    expect(stepsForElapsed(249, 250)).toBe(0);
  });

  it("no item takes more than ~8 s to reach its max", () => {
    for (const item of ALL_ITEMS) {
      const meta = itemMeta(item);
      expect((meta.max / meta.step) * pourInterval(item)).toBeLessThanOrEqual(8000);
    }
  });
});

describe("pantry", () => {
  it("maps all 9 concentrate kinds", () => {
    const labels = CONCENTRATE_KINDS.map((k) => ingredientForConcentrate(k).label);
    expect(labels).toEqual([
      "Arabica beans",
      "Decaf beans",
      "Cold-brew grounds",
      "Black tea",
      "Green tea",
      "Chai",
      "Herbal tea",
      "Matcha tin",
      "Chocolate base",
    ]);
  });

  it("sorts the drink's ingredient first", () => {
    const list = sortedPantry("matcha");
    expect(list[0]!.kind).toBe("matcha");
    expect(list).toHaveLength(9);
    expect(sortedPantry(null)[0]!.kind).toBe("espresso");
  });
});

describe("stage rail and empty cup", () => {
  const status = (r: Recipe | null) => stageRail(r).map((s) => s.status);

  it("empty, partly poured, poured, and with add-ons", () => {
    expect(status(null)).toEqual(["ready", "locked", "locked", "locked", "locked"]);
    expect(status(empty())).toEqual(["done", "ready", "locked", "locked", "locked"]);
    expect(status(edit(empty(), (x) => (x.concentrateMl = 30)))).toEqual([
      "done",
      "ready",
      "locked",
      "locked",
      "locked",
    ]);
    expect(status(edit(empty(), (x) => (x.concentrateMl = 60)))).toEqual([
      "done",
      "done",
      "ready",
      "ready",
      "ready",
    ]);
    const full = edit(defaultRecipe("cafe-latte"), (x) => {
      x.syrups.vanilla = 10;
      x.foams.coldFoam = 10;
    });
    expect(status(full)).toEqual(["done", "done", "done", "done", "done"]);
  });

  it("Lab disabled groups match the station's base rule", () => {
    for (const r of [
      null,
      empty(),
      edit(empty(), (x) => (x.concentrateMl = 30)),
      defaultRecipe("cafe-latte"),
    ]) {
      const stationBlocked =
        !canAdd(r, milk, ctx).ok &&
        ["no-drink", "empty-cup", "partly-poured", "weak-base"].includes(
          (canAdd(r, milk, ctx) as { code: string }).code,
        );
      expect(addOnsLocked(r)).toBe(stationBlocked);
    }
  });

  it("knows when the cup has content", () => {
    expect(hasContent(null)).toBe(false);
    expect(hasContent(empty())).toBe(false);
    expect(hasContent(edit(empty(), (x) => (x.waterMl = 10)))).toBe(true);
    expect(hasContent(edit(empty(), (x) => (x.toppings.cinnamon = 1)))).toBe(true);
  });
});

describe("machineStatus", () => {
  const latte = () => emptyRecipe("cafe-latte")!;
  const idle = { loaded: false, pouring: null };
  it("shows one line per machine state", () => {
    expect(machineStatus(null, idle)).toEqual({ mode: "off", text: "Pick a drink" });
    expect(machineStatus(latte(), idle)).toEqual({ mode: "load", text: "Load the hopper" });
    expect(machineStatus(latte(), { loaded: true, pouring: null })).toEqual({
      mode: "ready",
      text: "Ready · Espresso",
    });
    expect(machineStatus(latte(), { loaded: true, pouring: "concentrate" })).toEqual({
      mode: "pouring",
      text: "Pouring espresso…",
    });
    expect(machineStatus(latte(), { loaded: false, pouring: "water" }).text).toBe("Hot water…");
    expect(machineStatus(defaultRecipe("cafe-latte")!, { loaded: true, pouring: null })).toEqual({
      mode: "done",
      text: "Base done ✓",
    });
  });
  it("names the drink's own concentrate", () => {
    const matcha = emptyRecipe("iced-matcha-latte")!;
    expect(machineStatus(matcha, { loaded: true, pouring: null }).text).toBe("Ready · Matcha base");
  });
});

describe("water label", () => {
  const water: StationItem = { group: "water" };
  it("is hot for hot drinks and cold for iced ones", () => {
    expect(itemMeta(water, getPreset("cafe-latte")).label).toBe("Hot water");
    expect(itemMeta(water, getPreset("cold-brew")).label).toBe("Cold water");
    expect(itemMeta(water, getPreset("iced-americano")).label).toBe("Cold water");
  });
  it("follows the drink on the machine display and in the added message", () => {
    const iced = emptyRecipe("iced-americano")!;
    expect(machineStatus(iced, { loaded: false, pouring: "water" }).text).toBe("Cold water…");
    expect(addedMessage(iced, water, 50)).toContain("cold water");
    expect(addedMessage(emptyRecipe("cafe-latte")!, water, 50)).toContain("hot water");
  });
});
