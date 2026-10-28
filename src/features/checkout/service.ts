// Pure checkout rules: totals, VAT, Beans, pick-up times, demo payments.
import {
  clampBeans,
  levelDiscountCentavos,
  maxSpendableBeans,
  BEAN_VALUE_CENTAVOS,
} from "@/features/rewards/service";
import { vatBreakdown } from "@/lib/vat";

export const DELIVERY_FEE_CENTAVOS = 5_900;

export const BRANCHES = [
  { id: "makati", name: "CoffeeMate Makati", area: "Ayala" },
  { id: "bgc", name: "CoffeeMate BGC", area: "Taguig" },
  { id: "qc", name: "CoffeeMate Quezon City", area: "Maginhawa" },
  { id: "manila", name: "CoffeeMate Manila", area: "España" },
] as const;
export type BranchId = (typeof BRANCHES)[number]["id"];

export function branchName(id: string | null | undefined): string {
  return BRANCHES.find((b) => b.id === id)?.name ?? "CoffeeMate";
}

export type Totals = {
  drinkCount: number;
  itemsSubtotalCentavos: number;
  levelDiscountCentavos: number;
  deliveryFeeCentavos: number;
  totalCentavos: number;
  vatableSalesCentavos: number;
  vatCentavos: number;
  beansMax: number;
  beansApplied: number;
  beansValueCentavos: number;
  amountDueCentavos: number;
};

/** Total = drinks − level perk + delivery fee; VAT from the total; Beans then reduce the amount due. */
export function computeTotals(input: {
  lines: { unitCentavos: number; quantity: number }[];
  level: number;
  fulfilment: "pickup" | "delivery";
  beansRequested: number;
  beansBalance: number;
}): Totals {
  const itemsSubtotal = input.lines.reduce((a, l) => a + l.unitCentavos * l.quantity, 0);
  const drinkCount = input.lines.reduce((a, l) => a + l.quantity, 0);
  const levelDiscount = levelDiscountCentavos(itemsSubtotal, input.level);
  const deliveryFee = input.fulfilment === "delivery" && drinkCount > 0 ? DELIVERY_FEE_CENTAVOS : 0;
  const total = itemsSubtotal - levelDiscount + deliveryFee;
  const { vatableSales, vat } = vatBreakdown(total);
  const beansMax = maxSpendableBeans(total, input.beansBalance);
  const beansApplied = clampBeans(input.beansRequested, beansMax);
  const beansValue = beansApplied * BEAN_VALUE_CENTAVOS;
  return {
    drinkCount,
    itemsSubtotalCentavos: itemsSubtotal,
    levelDiscountCentavos: levelDiscount,
    deliveryFeeCentavos: deliveryFee,
    totalCentavos: total,
    vatableSalesCentavos: vatableSales,
    vatCentavos: vat,
    beansMax,
    beansApplied,
    beansValueCentavos: beansValue,
    amountDueCentavos: total - beansValue,
  };
}

// ---- Pick-up time ------------------------------------------------------------

const FIVE_MIN = 5 * 60_000;
const FIFTEEN_MIN = 15 * 60_000;
export const SCHEDULE_HORIZON_MS = 3 * 60 * 60_000;

/** Ready time = now + (5 + 2 × drinks) min, rounded up to the next 5 minutes (Manila is UTC+8, so UTC rounding matches). */
export function estimatePickup(now: Date, drinkCount: number): Date {
  const raw = now.getTime() + (5 + 2 * Math.max(1, drinkCount)) * 60_000;
  return new Date(Math.ceil(raw / FIVE_MIN) * FIVE_MIN);
}

/** "Schedule for later": every 15 minutes from the ETA, up to 3 hours after now. */
export function pickupSlots(now: Date, drinkCount: number): Date[] {
  const eta = estimatePickup(now, drinkCount).getTime();
  const end = now.getTime() + SCHEDULE_HORIZON_MS;
  const slots: Date[] = [];
  for (let t = eta; t <= end; t += FIFTEEN_MIN) slots.push(new Date(t));
  return slots;
}

/** Server check for a client-chosen slot: on the 5-minute grid, not before the ETA, within 3 hours. */
export function isValidSlot(slot: Date, now: Date, drinkCount: number): boolean {
  const t = slot.getTime();
  const eta = estimatePickup(now, drinkCount).getTime();
  // Allow a minute of clock skew between browser and server.
  return (
    t % FIVE_MIN === 0 && t >= eta - 60_000 && t <= now.getTime() + SCHEDULE_HORIZON_MS + 60_000
  );
}

// ---- Demo e-wallet payment -----------------------------------------------------

export const DEMO_OTP = "123456";
export const MAX_OTP_ATTEMPTS = 3;

/** Accepts 09XXXXXXXXX or +639XXXXXXXXX (spaces and dashes ignored); returns 09XXXXXXXXX. */
export function normalizePhPhone(input: string): string | null {
  const compact = input.replace(/[\s-]/g, "");
  if (/^09\d{9}$/.test(compact)) return compact;
  if (/^\+639\d{9}$/.test(compact)) return `0${compact.slice(3)}`;
  return null;
}

export function maskPhone(normalized: string): string {
  return normalized.slice(-4);
}

export type OtpState = { attempts: number; status: "pending" | "verified" | "restart" };

export const initialOtp: OtpState = { attempts: 0, status: "pending" };

/** 3 wrong tries restart the flow. */
export function submitOtp(state: OtpState, code: string): OtpState {
  if (state.status !== "pending") return state;
  if (code === DEMO_OTP) return { attempts: state.attempts, status: "verified" };
  const attempts = state.attempts + 1;
  return { attempts, status: attempts >= MAX_OTP_ATTEMPTS ? "restart" : "pending" };
}

export function canPayWithCoins(balanceCentavos: number, amountDueCentavos: number): boolean {
  return balanceCentavos >= amountDueCentavos;
}

export type PayChoice = "gcash" | "maya" | "coins";

export function paymentMethodFor(choice: PayChoice, amountDueCentavos: number) {
  if (amountDueCentavos === 0) return "beans_only" as const;
  if (choice === "coins") return "coins" as const;
  return choice === "gcash" ? ("gcash_demo" as const) : ("maya_demo" as const);
}

export const PAYMENT_LABEL: Record<string, string> = {
  gcash_demo: "GCash (demo)",
  maya_demo: "Maya (demo)",
  coins: "CoffeeCoins",
  beans_only: "Coffee Beans",
};
