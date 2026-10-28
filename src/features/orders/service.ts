// Pure order rules: codes, status flow and wording, QR payload.
import type { Fulfilment, OrderStatus } from "@/server/db/schema/orders";

export type { Fulfilment, OrderStatus };

export function formatOrderCode(n: number): string {
  return `CM-${String(n).padStart(4, "0")}`;
}

/** Unambiguous: no 0/O, 1/I/L. */
export const PICKUP_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const PICKUP_CODE_LENGTH = 6;

export function generatePickupCode(
  randomValues: (n: number) => Uint32Array = (n) => crypto.getRandomValues(new Uint32Array(n)),
): string {
  const v = randomValues(PICKUP_CODE_LENGTH);
  let out = "";
  for (let i = 0; i < PICKUP_CODE_LENGTH; i++)
    out += PICKUP_ALPHABET[v[i]! % PICKUP_ALPHABET.length];
  return out;
}

const FLOW: Record<Fulfilment, OrderStatus[]> = {
  pickup: ["placed", "brewing", "ready", "completed"],
  delivery: ["placed", "brewing", "out_for_delivery", "completed"],
};

export function statusSteps(fulfilment: Fulfilment): OrderStatus[] {
  return FLOW[fulfilment];
}

export function nextStatus(current: OrderStatus, fulfilment: Fulfilment): OrderStatus | null {
  const flow = FLOW[fulfilment];
  const i = flow.indexOf(current);
  if (i < 0 || i === flow.length - 1) return null;
  return flow[i + 1]!;
}

export function canTransition(from: OrderStatus, to: OrderStatus, fulfilment: Fulfilment): boolean {
  return nextStatus(from, fulfilment) === to;
}

export function statusLabel(status: OrderStatus, fulfilment: Fulfilment): string {
  switch (status) {
    case "placed":
      return "Order placed";
    case "brewing":
      return "Brewing your drinks";
    case "ready":
      return fulfilment === "pickup" ? "Ready for pick-up" : "On the way";
    case "out_for_delivery":
      return fulfilment === "delivery" ? "On the way" : "Ready for pick-up";
    case "completed":
      return fulfilment === "pickup" ? "Picked up" : "Delivered";
  }
}

/** Admin button text, e.g. "Advance to Ready for pick-up"; null when completed. */
export function advanceLabel(current: OrderStatus, fulfilment: Fulfilment): string | null {
  const next = nextStatus(current, fulfilment);
  return next ? `Advance to ${statusLabel(next, fulfilment)}` : null;
}

export function qrPayload(code: string, pickupCode: string): string {
  return `coffeemate:order:${code}:${pickupCode}`;
}
