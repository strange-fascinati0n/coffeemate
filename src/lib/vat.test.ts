// Unit tests for the VAT breakdown examples in the plan.
import { describe, expect, it } from "vitest";
import { vatBreakdown } from "./vat";

describe("vatBreakdown", () => {
  it.each([
    [11_200, 10_000, 1_200],
    [17_100, 15_268, 1_832],
    [19_100, 17_054, 2_046],
    [0, 0, 0],
  ])("₱%i centavos → vatable %i, VAT %i", (gross, vatable, vat) => {
    expect(vatBreakdown(gross)).toEqual({ vatableSales: vatable, vat });
  });

  it("rounds half up", () => {
    // 56 × 100 / 112 = 50 exactly; 7 × 100 / 112 = 6.25 → 6; 63 × 100 / 112 = 56.25 → 56
    expect(vatBreakdown(56).vatableSales).toBe(50);
    expect(vatBreakdown(7).vatableSales).toBe(6);
    // 1.12 × 100/112: gross 0.5 equivalent: 14 × 100 / 112 = 12.5 → 13
    expect(vatBreakdown(14).vatableSales).toBe(13);
  });

  it("always sums back to the gross", () => {
    for (const gross of [1, 99, 12_345, 3_138_700]) {
      const { vatableSales, vat } = vatBreakdown(gross);
      expect(vatableSales + vat).toBe(gross);
    }
  });

  it("rejects negative or fractional amounts", () => {
    expect(() => vatBreakdown(-1)).toThrow();
    expect(() => vatBreakdown(1.5)).toThrow();
  });
});
