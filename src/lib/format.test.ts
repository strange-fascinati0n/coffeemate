// Unit tests for money and Manila date formats.
import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, formatTime, plural } from "./format";

describe("formatMoney", () => {
  it.each([
    [0, "₱0.00"],
    [5, "₱0.05"],
    [15_300, "₱153.00"],
    [123_400, "₱1,234.00"],
    [3_138_700, "₱31,387.00"],
    [123_456_789_00, "₱123,456,789.00"],
    [-1_200, "−₱12.00"],
  ])("%i → %s", (centavos, text) => {
    expect(formatMoney(centavos)).toBe(text);
  });

  it("rejects fractional centavos", () => {
    expect(() => formatMoney(1.5)).toThrow();
  });
});

describe("formatDate (Asia/Manila)", () => {
  it("formats like Sep 17, 2026", () => {
    expect(formatDate(new Date("2026-09-17T04:00:00Z"))).toBe("Sep 17, 2026");
  });

  it("rolls over at Manila midnight (UTC+8), not UTC midnight", () => {
    expect(formatDate(new Date("2026-09-16T15:59:59Z"))).toBe("Sep 16, 2026");
    expect(formatDate(new Date("2026-09-16T16:00:00Z"))).toBe("Sep 17, 2026");
    expect(formatTime(new Date("2026-09-16T16:00:00Z"))).toBe("12:00 AM");
  });

  it("handles the new year boundary", () => {
    expect(formatDate("2026-12-31T16:30:00Z")).toBe("Jan 1, 2027");
  });
});

describe("plural", () => {
  it("picks the right form", () => {
    expect(plural(1, "drink")).toBe("1 drink");
    expect(plural(3, "drink")).toBe("3 drinks");
    expect(plural(0, "drink")).toBe("0 drinks");
  });
});
