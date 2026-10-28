// Unit tests for the default-address and max-8 rules.
import { describe, expect, it } from "vitest";
import { applyDefault, canAddLocation, nextDefaultAfterArchive, shouldBeDefault } from "./service";

describe("saved locations", () => {
  it("allows up to 8 active addresses", () => {
    expect(canAddLocation(0)).toBe(true);
    expect(canAddLocation(7)).toBe(true);
    expect(canAddLocation(8)).toBe(false);
  });

  it("makes the first address the default", () => {
    expect(shouldBeDefault(0, false)).toBe(true);
    expect(shouldBeDefault(2, false)).toBe(false);
    expect(shouldBeDefault(2, true)).toBe(true);
  });

  it("keeps exactly one default", () => {
    const list = [
      { id: "a", isDefault: true },
      { id: "b", isDefault: false },
      { id: "c", isDefault: true },
    ];
    const next = applyDefault(list, "b");
    expect(next.filter((l) => l.isDefault).map((l) => l.id)).toEqual(["b"]);
    expect(applyDefault(list, "missing").filter((l) => l.isDefault)).toHaveLength(1);
    expect(applyDefault([], null)).toEqual([]);
  });

  it("hands the default to the newest address after archiving it", () => {
    const remaining = [
      { id: "old", isDefault: false, createdAt: new Date("2026-01-01") },
      { id: "new", isDefault: false, createdAt: new Date("2026-05-01") },
    ];
    expect(nextDefaultAfterArchive(remaining)).toBe("new");
    expect(nextDefaultAfterArchive([{ ...remaining[0]!, isDefault: true }])).toBeNull();
    expect(nextDefaultAfterArchive([])).toBeNull();
  });
});

describe("placeTitle", () => {
  it("skips the label when the name already says it", async () => {
    const { placeTitle } = await import("./service");
    expect(placeTitle("Office", "office")).toBe("Office");
    expect(placeTitle("BGC office", "office")).toBe("BGC office (Office)");
    expect(placeTitle("Dorm", "campus")).toBe("Dorm (Campus-Dorm)");
  });
});
