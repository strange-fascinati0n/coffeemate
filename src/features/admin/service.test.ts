// Unit tests for Manila day/hour bucketing and safe maths.
import { describe, expect, it } from "vitest";
import {
  fillDays,
  fillHours,
  hourLabel,
  manilaDayKey,
  parseRange,
  percent,
  rangeStart,
  safeDiv,
  shortDay,
} from "./service";

describe("Manila ranges", () => {
  const now = new Date("2026-10-28T02:00:00Z"); // 10:00 AM Manila, Oct 28

  it("keys days by the Manila calendar", () => {
    expect(manilaDayKey(new Date("2026-10-27T15:59:59Z"))).toBe("2026-10-27");
    expect(manilaDayKey(new Date("2026-10-27T16:00:00Z"))).toBe("2026-10-28");
  });

  it("7 days starts at Manila midnight six days ago", () => {
    expect(rangeStart("7d", now)?.toISOString()).toBe("2026-10-21T16:00:00.000Z"); // Oct 22, 00:00 Manila
    expect(rangeStart("all", now)).toBeNull();
  });

  it("parses the range with a 30-day default", () => {
    expect(parseRange("7d")).toBe("7d");
    expect(parseRange("bogus")).toBe("30d");
    expect(parseRange(undefined)).toBe("30d");
  });

  it("zero-fills every day in the range", () => {
    const start = rangeStart("7d", now)!;
    const days = fillDays([{ day: "2026-10-25", value: 4 }], start, now);
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({ day: "2026-10-22", value: 0 });
    expect(days.find((d) => d.day === "2026-10-25")?.value).toBe(4);
    expect(days.at(-1)?.day).toBe("2026-10-28");
  });

  it("zero-fills 24 hours", () => {
    const hours = fillHours([{ hour: 9, value: 3 }]);
    expect(hours).toHaveLength(24);
    expect(hours[9]!.value).toBe(3);
    expect(hours[0]!.value).toBe(0);
    expect(hourLabel(0)).toBe("12a");
    expect(hourLabel(13)).toBe("1p");
  });
});

describe("safe maths", () => {
  it("never returns NaN", () => {
    expect(safeDiv(5, 0)).toBe(0);
    expect(safeDiv(0, 0)).toBe(0);
    expect(safeDiv(6, 3)).toBe(2);
    expect(percent(1, 0)).toBe("0%");
    expect(percent(1, 3)).toBe("33%");
  });

  it("formats short day labels", () => {
    expect(shortDay("2026-10-05")).toBe("Oct 5");
  });
});
