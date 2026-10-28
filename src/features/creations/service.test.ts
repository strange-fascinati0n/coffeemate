// Unit tests for creation names, duplicates and the share title.
import { describe, expect, it } from "vitest";
import { defaultRecipe } from "@/features/builder/catalog";
import { recipeHash } from "@/features/builder/recipe";
import {
  duplicateMessage,
  earnsCreationExp,
  findDuplicate,
  nameError,
  normalizeName,
  shareTitle,
} from "./service";

describe("creation names", () => {
  it("trims and collapses spaces", () => {
    expect(normalizeName("  Pumpkin   Cloud ")).toBe("Pumpkin Cloud");
  });

  it("requires 1–30 characters after trimming", () => {
    expect(nameError("   ")).toMatch(/name/);
    expect(nameError("a".repeat(30))).toBeNull();
    expect(nameError(` ${"a".repeat(30)} `)).toBeNull();
    expect(nameError("a".repeat(31))).toMatch(/30/);
  });
});

describe("duplicates", () => {
  const hash = recipeHash(defaultRecipe("cafe-latte"));
  const list = [
    { name: "Old one", recipeHash: hash, archivedAt: new Date() },
    { name: "Morning Latte", recipeHash: hash, archivedAt: null },
  ];

  it("finds an active creation with the same recipe hash", () => {
    expect(findDuplicate(list, hash)?.name).toBe("Morning Latte");
    expect(findDuplicate([list[0]!], hash)).toBeUndefined();
    expect(duplicateMessage("Morning Latte")).toBe(
      "You already saved this recipe as 'Morning Latte'.",
    );
  });

  it("gives +25 EXP only for a hash never saved before", () => {
    expect(earnsCreationExp([], hash)).toBe(true);
    expect(earnsCreationExp([list[0]!], hash)).toBe(false);
  });

  it("same recipe in a different key order is a duplicate", () => {
    const a = defaultRecipe("cafe-latte");
    const b = Object.fromEntries(Object.entries(a).reverse()) as typeof a;
    expect(recipeHash(b)).toBe(hash);
  });
});

describe("shareTitle", () => {
  it("keeps names up to 28 characters and shortens longer ones", () => {
    expect(shareTitle("Pumpkin Cloud")).toBe("Pumpkin Cloud");
    expect(shareTitle("a".repeat(28))).toHaveLength(28);
    const long = shareTitle("The Most Extraordinary Latte Ever");
    expect(long.length).toBeLessThanOrEqual(28);
    expect(long.endsWith("…")).toBe(true);
  });
});
