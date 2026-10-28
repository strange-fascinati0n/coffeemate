// Sample data for the dev seed: addresses, ~40 orders, creations, badges.
import { and, eq, inArray, sql } from "drizzle-orm";
import { defaultRecipe, PRESETS, type Recipe } from "../src/features/builder/catalog";
import { nutrition } from "../src/features/builder/nutrition";
import { priceRecipe } from "../src/features/builder/pricing";
import { ingredientRows, recipeHash, validateRecipe } from "../src/features/builder/recipe";
import { tasteProfile } from "../src/features/builder/taste";
import { BRANCHES, computeTotals, maskPhone } from "../src/features/checkout/service";
import { generatePickupCode, nextStatus } from "../src/features/orders/service";
import { beansEarned, expForOrder } from "../src/features/rewards/service";
import type { Db } from "../src/server/db";
import {
  creations,
  orderItemIngredients,
  orderItems,
  orders,
  profiles,
  savedLocations,
  userBadges,
  walletLedger,
} from "../src/server/db/schema";
import type { OrderStatus } from "../src/server/db/schema/orders";

/** Small deterministic PRNG so the seed is repeatable. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const PLACES = [
  {
    label: "office",
    name: "Office",
    addressLine: "6750 Ayala Ave, 20F",
    barangay: "San Lorenzo",
    city: "Makati City",
  },
  {
    label: "campus",
    name: "Dorm",
    addressLine: "Katipunan Ave, Room 304",
    barangay: "Loyola Heights",
    city: "Quezon City",
  },
  {
    label: "home",
    name: "Home",
    addressLine: "12 Kapitolyo St",
    barangay: "Kapitolyo",
    city: "Pasig City",
  },
  {
    label: "other",
    name: "Tita's place",
    addressLine: "88 Dapitan St",
    barangay: "Sampaloc",
    city: "Manila",
  },
  {
    label: "office",
    name: "BGC office",
    addressLine: "5th Ave cor. 26th St",
    barangay: "Fort Bonifacio",
    city: "Taguig City",
  },
] as const;

function vary(r: () => number, base: Recipe): Recipe {
  const x = structuredClone(base);
  const pick = r();
  if (pick < 0.25 && x.dairy.whole > 0) {
    const milk = (["oat", "almond", "soy", "coconut"] as const)[Math.floor(r() * 4)]!;
    x.dairy[milk] = x.dairy.whole;
    x.dairy.whole = 0;
  } else if (pick < 0.4) {
    x.syrups.pumpkinSpice = 10;
    x.toppings.cinnamon = 1;
  } else if (pick < 0.5) {
    x.syrups = { vanilla: 5, hazelnut: 5, caramel: 5, pumpkinSpice: 5, brownSugar: 5 };
  } else if (pick < 0.6) {
    x.foams.coldFoam = 20;
  } else if (pick < 0.68) {
    x.toppings.bobaPearls = 40;
  } else if (pick < 0.76) {
    x.concentrateMl = Math.min(240, x.concentrateMl + 30);
  } else if (pick < 0.82) {
    x.toppings.whippedCream = Math.max(x.toppings.whippedCream, 30);
    x.toppings.caramelDrizzle = 10;
  }
  return x;
}

export async function seedSampleData(db: Db, userIds: Record<string, string>): Promise<void> {
  const customers = Object.entries(userIds)
    .filter(([email]) => !email.startsWith("admin@"))
    .map(([, id]) => id);
  const everyone = Object.values(userIds);
  if (!customers.length) return;

  const [{ n }] = (await db
    .select({ n: sql<number>`count(*)::int` })
    .from(orders)
    .where(inArray(orders.userId, everyone))) as [{ n: number }];
  if (n >= 30) {
    console.log(`Sample orders already present (${n}); skipping.`);
    return;
  }

  const r = rng(20261028);
  const now = Date.now();

  // Saved addresses per customer.
  const addressBook = new Map<string, (typeof savedLocations.$inferSelect)[]>();
  for (const [i, userId] of customers.entries()) {
    let list = await db.select().from(savedLocations).where(eq(savedLocations.userId, userId));
    if (!list.length) {
      const places = PLACES.filter(
        (_, j) => j % customers.length === i % customers.length || j === 4,
      );
      list = await db
        .insert(savedLocations)
        .values(places.map((p, k) => ({ ...p, userId, isDefault: k === 0 })))
        .returning();
    }
    addressBook.set(userId, list);
  }

  const presets = PRESETS.filter((p) => p.id !== "espresso");
  const buyers = [...customers, ...customers, ...everyone];
  let created = 0;

  for (let i = 0; i < 40; i++) {
    const userId = buyers[Math.floor(r() * buyers.length)]!;
    const daysAgo = Math.floor(r() * 30);
    const hour = [7, 8, 8, 9, 10, 12, 13, 15, 15, 16, 17, 19, 20][Math.floor(r() * 13)]!;
    const createdAt = new Date(now - daysAgo * 86_400_000);
    createdAt.setUTCHours(hour - 8 < 0 ? hour + 16 : hour - 8, Math.floor(r() * 60), 0, 0);
    if (createdAt.getTime() > now) createdAt.setTime(now - 3_600_000);

    const lineCount = 1 + Math.floor(r() * 3);
    const lines = Array.from({ length: lineCount }, () => {
      const preset = presets[Math.floor(r() * presets.length)]!;
      const recipe = vary(r, defaultRecipe(preset.id));
      const check = validateRecipe(recipe, { level: 1 });
      const safe = check.ok ? check.recipe : defaultRecipe(preset.id);
      return {
        name: preset.name,
        recipe: safe,
        quantity: 1 + Math.floor(r() * 2),
        unitCentavos: priceRecipe(safe),
      };
    });

    const delivery = r() < 0.4 && (addressBook.get(userId)?.length ?? 0) > 0;
    const loc = delivery
      ? addressBook.get(userId)![Math.floor(r() * addressBook.get(userId)!.length)]!
      : null;
    const branch = BRANCHES[Math.floor(r() * BRANCHES.length)]!;
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    const useBeans = r() < 0.25 ? (profile?.beans ?? 0) : 0;
    const totals = computeTotals({
      lines,
      level: 1,
      fulfilment: delivery ? "delivery" : "pickup",
      beansRequested: useBeans,
      beansBalance: profile?.beans ?? 0,
    });
    const method = (["gcash_demo", "maya_demo", "gcash_demo", "coins"] as const)[
      Math.floor(r() * 4)
    ]!;
    const payMethod =
      method === "coins" && (profile?.coinsCentavos ?? 0) < totals.amountDueCentavos
        ? "gcash_demo"
        : method;
    const drinkCount = lines.reduce((a, l) => a + l.quantity, 0);
    const exp = expForOrder(drinkCount, totals.totalCentavos);
    const earned = beansEarned(totals.amountDueCentavos);

    let status: OrderStatus = "placed";
    const fulfilment = delivery ? "delivery" : "pickup";
    const steps = daysAgo > 0 ? 3 : Math.floor(r() * 4);
    for (let s = 0; s < steps; s++) status = nextStatus(status, fulfilment) ?? status;

    await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          userId,
          status,
          fulfilment,
          branchId: delivery ? null : branch.id,
          deliveryLabel: loc?.label ?? null,
          deliveryName: loc?.name ?? null,
          deliveryAddressLine: loc?.addressLine ?? null,
          deliveryBarangay: loc?.barangay ?? null,
          deliveryCity: loc?.city ?? null,
          pickupCode: generatePickupCode(),
          itemsSubtotalCentavos: totals.itemsSubtotalCentavos,
          levelDiscountCentavos: totals.levelDiscountCentavos,
          deliveryFeeCentavos: totals.deliveryFeeCentavos,
          totalCentavos: totals.totalCentavos,
          vatableSalesCentavos: totals.vatableSalesCentavos,
          vatCentavos: totals.vatCentavos,
          beansApplied: totals.beansApplied,
          amountDueCentavos: totals.amountDueCentavos,
          paymentMethod: payMethod,
          maskedPhone: payMethod === "coins" ? null : maskPhone("09171234567"),
          expEarned: exp,
          beansEarned: earned,
          idempotencyKey: crypto.randomUUID(),
          createdAt,
          updatedAt: createdAt,
        })
        .returning({ id: orders.id });
      for (const l of lines) {
        const m = nutrition(l.recipe);
        const [item] = await tx
          .insert(orderItems)
          .values({
            orderId: order!.id,
            name: l.name,
            quantity: l.quantity,
            unitPriceCentavos: l.unitCentavos,
            recipe: l.recipe,
            kcal: m.kcal,
            carbs: m.carbsG,
            fat: m.fatG,
            protein: m.proteinG,
            sugar: m.sugarG,
            caffeine: m.caffeineMg,
            taste: tasteProfile(l.recipe),
            createdAt,
          })
          .returning({ id: orderItems.id });
        await tx.insert(orderItemIngredients).values(
          ingredientRows(l.recipe).map((row) => ({
            orderItemId: item!.id,
            group: row.group,
            ingredientKey: row.key,
            amount: row.amount,
            unit: row.unit,
          })),
        );
      }
      const coins = payMethod === "coins" ? totals.amountDueCentavos : 0;
      const ledger = [
        totals.beansApplied
          ? {
              userId,
              currency: "beans" as const,
              delta: -totals.beansApplied,
              reason: "order_spend" as const,
              orderId: order!.id,
              createdAt,
            }
          : null,
        coins
          ? {
              userId,
              currency: "coins" as const,
              delta: -coins,
              reason: "order_spend" as const,
              orderId: order!.id,
              createdAt,
            }
          : null,
        earned
          ? {
              userId,
              currency: "beans" as const,
              delta: earned,
              reason: "order_earn" as const,
              orderId: order!.id,
              createdAt,
            }
          : null,
      ].filter((x) => x !== null);
      if (ledger.length) await tx.insert(walletLedger).values(ledger);
      await tx
        .update(profiles)
        .set({
          exp: sql`${profiles.exp} + ${exp}`,
          beans: sql`${profiles.beans} - ${totals.beansApplied} + ${earned}`,
          coinsCentavos: sql`${profiles.coinsCentavos} - ${coins}`,
        })
        .where(eq(profiles.userId, userId));
      await tx
        .insert(userBadges)
        .values({ userId, badgeKey: "first_sip", unlockedAt: createdAt })
        .onConflictDoNothing();
      if (totals.beansApplied) {
        await tx
          .insert(userBadges)
          .values({ userId, badgeKey: "bean_counter", unlockedAt: createdAt })
          .onConflictDoNothing();
      }
    });
    created++;
  }

  // A couple of creations for the first customer.
  const first = customers[0]!;
  const samples: [string, string, Recipe][] = [
    [
      "Pumpkin Cloud",
      "leaf",
      {
        ...defaultRecipe("cafe-latte"),
        syrups: { ...defaultRecipe("cafe-latte").syrups, pumpkinSpice: 15 },
        toppings: { ...defaultRecipe("cafe-latte").toppings, cinnamon: 2 },
      },
    ],
    [
      "Keto Morning",
      "sun",
      {
        ...defaultRecipe("americano"),
        waterMl: 180,
        dairy: { ...defaultRecipe("americano").dairy, almond: 60 },
      },
    ],
  ];
  for (const [name, iconKey, recipe] of samples) {
    const hash = recipeHash(recipe);
    const exists = await db
      .select({ id: creations.id })
      .from(creations)
      .where(and(eq(creations.userId, first), eq(creations.recipeHash, hash)));
    if (!exists.length)
      await db.insert(creations).values({ userId: first, name, iconKey, recipe, recipeHash: hash });
  }

  console.log(`Seeded ${created} sample orders, addresses and creations.`);
}
