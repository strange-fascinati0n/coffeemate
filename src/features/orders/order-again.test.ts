// Unit tests for the "Order again" picker.
import { describe, expect, it } from "vitest";
import { defaultRecipe } from "@/features/builder/catalog";
import { pickOrderAgain } from "./order-again";

const at = (m: number) => new Date(2026, 9, 28, 10, m);

describe("pickOrderAgain", () => {
  it("returns the newest 3 distinct recipes", () => {
    const latte = defaultRecipe("cafe-latte");
    const items = [
      { name: "Cafe Latte", recipe: latte, at: at(1), kind: "order" as const },
      { name: "Americano", recipe: defaultRecipe("americano"), at: at(2), kind: "order" as const },
      { name: "My Latte", recipe: latte, at: at(5), kind: "creation" as const },
      { name: "Chai", recipe: defaultRecipe("chai-latte"), at: at(3), kind: "order" as const },
      { name: "Mocha", recipe: defaultRecipe("mocha-latte"), at: at(0), kind: "order" as const },
    ];
    expect(pickOrderAgain(items).map((i) => i.name)).toEqual(["My Latte", "Chai", "Americano"]);
  });

  it("is empty for a new user", () => {
    expect(pickOrderAgain([])).toEqual([]);
  });
});
