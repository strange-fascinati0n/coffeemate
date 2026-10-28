// Places an order: re-prices every drink and writes everything in one transaction.
"use server";

import { and, count, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getPreset, type Recipe } from "@/features/builder/catalog";
import { nutrition, nutritionRaw } from "@/features/builder/nutrition";
import { priceRecipe } from "@/features/builder/pricing";
import { ingredientRows, validateRecipe } from "@/features/builder/recipe";
import { tasteProfile } from "@/features/builder/taste";
import { generatePickupCode } from "@/features/orders/service";
import { levelForExp } from "@/features/rewards/levels";
import {
  badgesForOrder,
  beansEarned as beansEarnedFor,
  expForOrder,
} from "@/features/rewards/service";
import { fail, GENERIC_ERROR, ok, type ActionResult } from "@/lib/action-result";
import { requirePermission } from "@/server/authz";
import { db } from "@/server/db";
import {
  orderItemIngredients,
  orderItems,
  orders,
  profiles,
  savedLocations,
  userBadges,
  walletLedger,
} from "@/server/db/schema";
import { placeOrderSchema, type PlaceOrderInput } from "./schema";
import {
  canPayWithCoins,
  computeTotals,
  DEMO_OTP,
  isValidSlot,
  maskPhone,
  normalizePhPhone,
  paymentMethodFor,
} from "./service";

export type PlaceOrderResult = {
  orderId: string;
  levelUp: { level: number; title: string } | null;
  newBadges: string[];
  expEarned: number;
};

class OrderError extends Error {}

async function existingOrder(userId: string, key: string): Promise<string | null> {
  const [row] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.idempotencyKey, key), eq(orders.userId, userId)));
  return row?.id ?? null;
}

export async function placeOrderAction(
  input: PlaceOrderInput,
): Promise<ActionResult<PlaceOrderResult>> {
  const user = await requirePermission("order.create");
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? GENERIC_ERROR);
  const req = parsed.data;

  // A repeated tap with the same key returns the first order.
  const already = await existingOrder(user.id, req.idempotencyKey);
  if (already) return ok({ orderId: already, levelUp: null, newBadges: [], expEarned: 0 });

  try {
    const result = await db.transaction(async (tx) => {
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.userId, user.id))
        .for("update");
      if (!profile) throw new OrderError(GENERIC_ERROR);
      const before = levelForExp(profile.exp);

      // Re-validate and re-price every drink on the server.
      const drinks = req.lines.map((line) => {
        const check = validateRecipe(line.recipe, { level: before.level });
        if (!check.ok) throw new OrderError(`${line.name}: ${check.errors[0]}`);
        const recipe: Recipe = check.recipe;
        const raw = nutritionRaw(recipe);
        return {
          name: line.name || getPreset(recipe.baseId)!.name,
          quantity: line.quantity,
          recipe,
          unitCentavos: priceRecipe(recipe),
          macros: nutrition(recipe),
          sugarRaw: raw.sugarG,
          taste: tasteProfile(recipe),
        };
      });

      // Fulfilment details.
      let snapshot: Partial<typeof orders.$inferInsert> = {};
      if (req.fulfilment === "delivery") {
        const [loc] = await tx
          .select()
          .from(savedLocations)
          .where(
            and(
              eq(savedLocations.id, req.locationId!),
              eq(savedLocations.userId, user.id),
              isNull(savedLocations.archivedAt),
            ),
          );
        if (!loc) throw new OrderError("That delivery address is no longer available.");
        snapshot = {
          deliveryLabel: loc.label,
          deliveryName: loc.name,
          deliveryAddressLine: loc.addressLine,
          deliveryBarangay: loc.barangay,
          deliveryCity: loc.city,
          deliveryLandmark: loc.landmark,
        };
      } else {
        snapshot = { branchId: req.branchId! };
      }
      const drinkCount = drinks.reduce((a, d) => a + d.quantity, 0);
      let scheduledFor: Date | null = null;
      if (req.fulfilment === "pickup" && req.scheduledFor) {
        scheduledFor = new Date(req.scheduledFor);
        if (!isValidSlot(scheduledFor, new Date(), drinkCount)) {
          throw new OrderError("That pick-up time is no longer available. Pick another.");
        }
      }

      const totals = computeTotals({
        lines: drinks,
        level: before.level,
        fulfilment: req.fulfilment,
        beansRequested: req.beansRequested,
        beansBalance: profile.beans,
      });
      if (totals.amountDueCentavos !== req.expectedAmountDueCentavos) {
        throw new OrderError("Your total changed. Check the summary and try again.");
      }

      // Demo payment checks (nothing is charged).
      const method = paymentMethodFor(req.payment.choice, totals.amountDueCentavos);
      let maskedPhone: string | null = null;
      if (method === "gcash_demo" || method === "maya_demo") {
        const phone = normalizePhPhone(req.payment.phone ?? "");
        if (!phone) throw new OrderError("Enter a valid PH mobile number.");
        if (req.payment.otp !== DEMO_OTP) throw new OrderError("That code isn't right. Try again.");
        maskedPhone = maskPhone(phone);
      }
      const coinsSpent = method === "coins" ? totals.amountDueCentavos : 0;
      if (method === "coins" && !canPayWithCoins(profile.coinsCentavos, coinsSpent)) {
        throw new OrderError("Not enough CoffeeCoins. Top up or choose an e-wallet.");
      }

      const [{ n: previousOrders }] = (await tx
        .select({ n: count() })
        .from(orders)
        .where(eq(orders.userId, user.id))) as [{ n: number }];
      const owned = new Set(
        (
          await tx
            .select({ k: userBadges.badgeKey })
            .from(userBadges)
            .where(eq(userBadges.userId, user.id))
        ).map((b) => b.k),
      );
      const newBadges = badgesForOrder({
        drinks: drinks.map((d) => ({ recipe: d.recipe, sugarG: d.sugarRaw })),
        isFirstOrder: previousOrders === 0,
        beansSpent: totals.beansApplied,
        owned,
      });
      const expEarned = expForOrder(drinkCount, totals.totalCentavos);
      const beansEarned = method === "beans_only" ? 0 : beansEarnedFor(totals.amountDueCentavos);

      const [order] = await tx
        .insert(orders)
        .values({
          userId: user.id,
          fulfilment: req.fulfilment,
          ...snapshot,
          pickupCode: generatePickupCode(),
          scheduledFor,
          itemsSubtotalCentavos: totals.itemsSubtotalCentavos,
          levelDiscountCentavos: totals.levelDiscountCentavos,
          deliveryFeeCentavos: totals.deliveryFeeCentavos,
          totalCentavos: totals.totalCentavos,
          vatableSalesCentavos: totals.vatableSalesCentavos,
          vatCentavos: totals.vatCentavos,
          beansApplied: totals.beansApplied,
          amountDueCentavos: totals.amountDueCentavos,
          paymentMethod: method,
          maskedPhone,
          expEarned,
          beansEarned,
          idempotencyKey: req.idempotencyKey,
        })
        .returning({ id: orders.id });
      const orderId = order!.id;

      for (const d of drinks) {
        const [item] = await tx
          .insert(orderItems)
          .values({
            orderId,
            name: d.name,
            quantity: d.quantity,
            unitPriceCentavos: d.unitCentavos,
            recipe: d.recipe,
            kcal: d.macros.kcal,
            carbs: d.macros.carbsG,
            fat: d.macros.fatG,
            protein: d.macros.proteinG,
            sugar: d.macros.sugarG,
            caffeine: d.macros.caffeineMg,
            taste: d.taste,
          })
          .returning({ id: orderItems.id });
        const rows = ingredientRows(d.recipe);
        if (rows.length) {
          await tx.insert(orderItemIngredients).values(
            rows.map((r) => ({
              orderItemId: item!.id,
              group: r.group,
              ingredientKey: r.key,
              amount: r.amount,
              unit: r.unit,
            })),
          );
        }
      }

      const ledger: (typeof walletLedger.$inferInsert)[] = [];
      if (totals.beansApplied > 0) {
        ledger.push({
          userId: user.id,
          currency: "beans",
          delta: -totals.beansApplied,
          reason: "order_spend",
          orderId,
        });
      }
      if (coinsSpent > 0) {
        ledger.push({
          userId: user.id,
          currency: "coins",
          delta: -coinsSpent,
          reason: "order_spend",
          orderId,
        });
      }
      if (beansEarned > 0) {
        ledger.push({
          userId: user.id,
          currency: "beans",
          delta: beansEarned,
          reason: "order_earn",
          orderId,
        });
      }
      if (ledger.length) await tx.insert(walletLedger).values(ledger);

      // Guarded balance update: never below zero (CHECK constraints back this up).
      const updated = await tx
        .update(profiles)
        .set({
          exp: sql`${profiles.exp} + ${expEarned}`,
          beans: sql`${profiles.beans} - ${totals.beansApplied} + ${beansEarned}`,
          coinsCentavos: sql`${profiles.coinsCentavos} - ${coinsSpent}`,
        })
        .where(
          and(
            eq(profiles.userId, user.id),
            sql`${profiles.beans} >= ${totals.beansApplied}`,
            sql`${profiles.coinsCentavos} >= ${coinsSpent}`,
          ),
        )
        .returning({ exp: profiles.exp });
      if (!updated.length)
        throw new OrderError("Your balance changed. Check the summary and try again.");

      if (newBadges.length) {
        await tx
          .insert(userBadges)
          .values(newBadges.map((badgeKey) => ({ userId: user.id, badgeKey })))
          .onConflictDoNothing();
      }

      const after = levelForExp(updated[0]!.exp);
      return {
        orderId,
        levelUp: after.level > before.level ? { level: after.level, title: after.title } : null,
        newBadges,
        expEarned,
      };
    });

    revalidatePath("/orders");
    revalidatePath("/me");
    revalidatePath("/");
    return ok(result);
  } catch (error) {
    if (error instanceof OrderError) return fail(error.message);
    // A concurrent double tap loses the unique-key race: return the order that won.
    const winner = await existingOrder(user.id, req.idempotencyKey);
    if (winner) return ok({ orderId: winner, levelUp: null, newBadges: [], expEarned: 0 });
    console.error("placeOrder failed", { userId: user.id });
    return fail();
  }
}
