// Unit tests for order codes, status flow, wording and QR payload.
import { describe, expect, it } from "vitest";
import { vatBreakdown } from "@/lib/vat";
import {
  advanceLabel,
  canTransition,
  formatOrderCode,
  generatePickupCode,
  nextStatus,
  PICKUP_ALPHABET,
  qrPayload,
  statusLabel,
} from "./service";

describe("codes", () => {
  it("formats order codes like CM-0001", () => {
    expect(formatOrderCode(1)).toBe("CM-0001");
    expect(formatOrderCode(42)).toBe("CM-0042");
    expect(formatOrderCode(12345)).toBe("CM-12345");
  });

  it("pick-up codes are 6 unambiguous characters", () => {
    for (let i = 0; i < 50; i++) {
      const c = generatePickupCode();
      expect(c).toMatch(/^[A-Z2-9]{6}$/);
      expect(c).not.toMatch(/[01OIL]/);
    }
    expect(generatePickupCode((n) => new Uint32Array(n))).toBe("AAAAAA");
    expect(PICKUP_ALPHABET).toHaveLength(31);
  });

  it("builds the QR payload", () => {
    expect(qrPayload("CM-0007", "K7Q2ZP")).toBe("coffeemate:order:CM-0007:K7Q2ZP");
  });
});

describe("status flow", () => {
  it("pick-up: placed → brewing → ready → completed", () => {
    expect(nextStatus("placed", "pickup")).toBe("brewing");
    expect(nextStatus("brewing", "pickup")).toBe("ready");
    expect(nextStatus("ready", "pickup")).toBe("completed");
    expect(nextStatus("completed", "pickup")).toBeNull();
  });

  it("delivery: placed → brewing → out_for_delivery → completed", () => {
    expect(nextStatus("brewing", "delivery")).toBe("out_for_delivery");
    expect(nextStatus("out_for_delivery", "delivery")).toBe("completed");
    expect(nextStatus("ready", "delivery")).toBeNull();
  });

  it("allows only the next step", () => {
    expect(canTransition("placed", "brewing", "pickup")).toBe(true);
    expect(canTransition("placed", "ready", "pickup")).toBe(false);
    expect(canTransition("brewing", "ready", "delivery")).toBe(false);
    expect(canTransition("completed", "placed", "pickup")).toBe(false);
  });

  it.each([
    ["placed", "Order placed", "Order placed"],
    ["brewing", "Brewing your drinks", "Brewing your drinks"],
    ["completed", "Picked up", "Delivered"],
  ] as const)("%s wording (pick-up / delivery)", (status, pickup, delivery) => {
    expect(statusLabel(status, "pickup")).toBe(pickup);
    expect(statusLabel(status, "delivery")).toBe(delivery);
  });

  it("ready and out-for-delivery wording", () => {
    expect(statusLabel("ready", "pickup")).toBe("Ready for pick-up");
    expect(statusLabel("out_for_delivery", "delivery")).toBe("On the way");
  });

  it("advance button wording per fulfilment; none when completed", () => {
    expect(advanceLabel("brewing", "pickup")).toBe("Advance to Ready for pick-up");
    expect(advanceLabel("brewing", "delivery")).toBe("Advance to On the way");
    expect(advanceLabel("ready", "pickup")).toBe("Advance to Picked up");
    expect(advanceLabel("completed", "delivery")).toBeNull();
  });
});

describe("receipt VAT line", () => {
  it("sample order: ₱171.00 + ₱59.00 delivery → VATable ₱205.36, VAT ₱24.64", () => {
    expect(vatBreakdown(17_100 + 5_900)).toEqual({ vatableSales: 20_536, vat: 2_464 });
  });
});
