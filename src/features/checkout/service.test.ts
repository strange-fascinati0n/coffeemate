// Unit tests for totals, pick-up times and the demo payment rules.
import { describe, expect, it } from "vitest";
import { formatDate, formatTime } from "@/lib/format";
import {
  canPayWithCoins,
  computeTotals,
  estimatePickup,
  initialOtp,
  isValidSlot,
  maskPhone,
  normalizePhPhone,
  paymentMethodFor,
  pickupSlots,
  submitOtp,
} from "./service";

const base = { level: 1, fulfilment: "pickup" as const, beansRequested: 0, beansBalance: 100 };

describe("computeTotals", () => {
  it("pick-up: subtotal, VAT inside the total, no fee", () => {
    const t = computeTotals({ ...base, lines: [{ unitCentavos: 15_300, quantity: 2 }] });
    expect(t).toMatchObject({
      drinkCount: 2,
      itemsSubtotalCentavos: 30_600,
      deliveryFeeCentavos: 0,
      totalCentavos: 30_600,
      vatableSalesCentavos: 27_321,
      vatCentavos: 3_279,
      amountDueCentavos: 30_600,
    });
  });

  it("delivery adds the flat ₱59.00 fee into the VATable total", () => {
    const t = computeTotals({
      ...base,
      fulfilment: "delivery",
      lines: [{ unitCentavos: 15_300, quantity: 1 }],
    });
    expect(t.deliveryFeeCentavos).toBe(5_900);
    expect(t.totalCentavos).toBe(21_200);
    expect(t.vatableSalesCentavos + t.vatCentavos).toBe(21_200);
  });

  it("applies the level perk to drinks only, before the fee", () => {
    const t = computeTotals({
      ...base,
      level: 5,
      fulfilment: "delivery",
      lines: [{ unitCentavos: 10_000, quantity: 1 }],
    });
    expect(t.levelDiscountCentavos).toBe(300);
    expect(t.totalCentavos).toBe(10_000 - 300 + 5_900);
  });

  it("Beans reduce the amount due after VAT, capped at half and in 10-Bean steps", () => {
    const t = computeTotals({
      ...base,
      beansBalance: 1_000,
      beansRequested: 999,
      lines: [{ unitCentavos: 15_300, quantity: 1 }],
    });
    expect(t.beansMax).toBe(150);
    expect(t.beansApplied).toBe(150);
    expect(t.beansValueCentavos).toBe(7_500);
    expect(t.amountDueCentavos).toBe(7_800);
    expect(t.vatableSalesCentavos + t.vatCentavos).toBe(15_300);
  });

  it("Beans-covers-half case: amount due is exactly half", () => {
    const t = computeTotals({
      ...base,
      beansBalance: 500,
      beansRequested: 500,
      lines: [{ unitCentavos: 20_000, quantity: 1 }],
    });
    expect(t.beansApplied).toBe(200);
    expect(t.amountDueCentavos).toBe(10_000);
  });

  it("zero-amount-due case: an empty tray owes nothing", () => {
    const t = computeTotals({ ...base, fulfilment: "delivery", lines: [] });
    expect(t).toMatchObject({
      totalCentavos: 0,
      deliveryFeeCentavos: 0,
      beansMax: 0,
      amountDueCentavos: 0,
    });
    expect(paymentMethodFor("gcash", t.amountDueCentavos)).toBe("beans_only");
  });

  it("no Beans balance means none can be applied", () => {
    const t = computeTotals({
      ...base,
      beansBalance: 0,
      beansRequested: 50,
      lines: [{ unitCentavos: 15_300, quantity: 1 }],
    });
    expect(t.beansApplied).toBe(0);
  });
});

describe("estimatePickup (Asia/Manila)", () => {
  it("now + 5 + 2 per drink, rounded up to 5 minutes", () => {
    const now = new Date("2026-10-28T02:01:30Z"); // 10:01:30 AM Manila
    expect(formatTime(estimatePickup(now, 1))).toBe("10:10 AM"); // 10:08:30 → 10:10
    expect(formatTime(estimatePickup(now, 3))).toBe("10:15 AM"); // 10:12:30 → 10:15
  });

  it("keeps an exact 5-minute boundary", () => {
    const now = new Date("2026-10-28T02:03:00Z"); // 10:03 + 7 = 10:10
    expect(formatTime(estimatePickup(now, 1))).toBe("10:10 AM");
  });

  it("crosses midnight in Manila", () => {
    const now = new Date("2026-10-28T15:55:00Z"); // 11:55 PM Manila
    const eta = estimatePickup(now, 2); // 12:04 AM → 12:05 AM next day
    expect(formatTime(eta)).toBe("12:05 AM");
    expect(formatDate(eta)).toBe("Oct 29, 2026");
  });

  it("offers 15-minute slots up to 3 hours ahead", () => {
    const now = new Date("2026-10-28T02:00:00Z");
    const slots = pickupSlots(now, 1); // ETA 10:10, then every 15 min until 13:00
    expect(formatTime(slots[0]!)).toBe("10:10 AM");
    expect(formatTime(slots[1]!)).toBe("10:25 AM");
    expect(formatTime(slots.at(-1)!)).toBe("12:55 PM");
    expect(slots.every((s) => isValidSlot(s, now, 1))).toBe(true);
    expect(isValidSlot(new Date("2026-10-28T02:05:00Z"), now, 1)).toBe(false); // before ETA
    expect(isValidSlot(new Date("2026-10-28T05:30:00Z"), now, 1)).toBe(false); // past 3 hours
  });
});

describe("demo payments", () => {
  it.each([
    ["09171234567", "09171234567"],
    ["0917 123 4567", "09171234567"],
    ["+639171234567", "09171234567"],
    ["+63 917-123-4567", "09171234567"],
  ])("accepts %s", (input, out) => {
    expect(normalizePhPhone(input)).toBe(out);
  });

  it.each(["9171234567", "0817123456", "+63917123456", "0917123456a", ""])(
    "rejects %s",
    (input) => {
      expect(normalizePhPhone(input)).toBeNull();
    },
  );

  it("stores only the last 4 digits", () => {
    expect(maskPhone("09171234567")).toBe("4567");
  });

  it("OTP: 123456 verifies; 3 wrong tries restart", () => {
    expect(submitOtp(initialOtp, "123456").status).toBe("verified");
    let s = submitOtp(initialOtp, "000000");
    expect(s).toEqual({ attempts: 1, status: "pending" });
    s = submitOtp(s, "111111");
    expect(s.status).toBe("pending");
    s = submitOtp(s, "222222");
    expect(s).toEqual({ attempts: 3, status: "restart" });
    expect(submitOtp(s, "123456").status).toBe("restart");
  });

  it("CoffeeCoins must cover the amount due", () => {
    expect(canPayWithCoins(100_000, 100_000)).toBe(true);
    expect(canPayWithCoins(99_999, 100_000)).toBe(false);
  });

  it("maps the payment choice to the stored method", () => {
    expect(paymentMethodFor("gcash", 100)).toBe("gcash_demo");
    expect(paymentMethodFor("maya", 100)).toBe("maya_demo");
    expect(paymentMethodFor("coins", 100)).toBe("coins");
  });
});
