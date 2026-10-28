// Admin reads: orders queue and the business dashboard aggregates.
import "server-only";
import { and, desc, eq, gte, ilike, or, sql, type SQL } from "drizzle-orm";
import { CATEGORIES, getPreset } from "@/features/builder/catalog";
import { levelForExp } from "@/features/rewards/levels";
import { db } from "@/server/db";
import {
  orderItemIngredients,
  orderItems,
  orders,
  profiles,
  user,
  userBadges,
} from "@/server/db/schema";
import type { OrderStatus } from "@/server/db/schema/orders";
import { fillDays, fillHours, rangeStart, safeDiv, type RangeId } from "./service";

// Inlined as a literal so SELECT and GROUP BY expressions match exactly.
const TZ = sql.raw("'Asia/Manila'");
const n = (v: unknown) => Number(v ?? 0);

// ---- Orders queue -------------------------------------------------------------

export async function listOrdersForAdmin(filter: { status?: OrderStatus; q?: string }) {
  const where: SQL[] = [];
  if (filter.status) where.push(eq(orders.status, filter.status));
  const q = filter.q?.trim();
  if (q) where.push(or(ilike(orders.code, `%${q}%`), ilike(orders.pickupCode, `%${q}%`))!);
  return db
    .select({
      id: orders.id,
      code: orders.code,
      pickupCode: orders.pickupCode,
      status: orders.status,
      fulfilment: orders.fulfilment,
      totalCentavos: orders.totalCentavos,
      createdAt: orders.createdAt,
      customerName: user.name,
    })
    .from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(100);
}

// ---- Dashboard ----------------------------------------------------------------

export async function getDashboard(range: RangeId, now = new Date()) {
  const start = rangeStart(range, now);
  const inRange = start ? gte(orders.createdAt, start) : undefined;
  const manilaDay = sql<string>`to_char(${orders.createdAt} at time zone ${TZ}, 'YYYY-MM-DD')`;
  const manilaHour = sql<number>`extract(hour from ${orders.createdAt} at time zone ${TZ})::int`;

  const [kpi] = await db
    .select({
      orders: sql<number>`count(*)::int`,
      gross: sql<number>`coalesce(sum(${orders.totalCentavos}), 0)::bigint`,
      vatable: sql<number>`coalesce(sum(${orders.vatableSalesCentavos}), 0)::bigint`,
      vat: sql<number>`coalesce(sum(${orders.vatCentavos}), 0)::bigint`,
      beans: sql<number>`coalesce(sum(${orders.beansApplied}), 0)::bigint`,
      customers: sql<number>`count(distinct ${orders.userId})::int`,
    })
    .from(orders)
    .where(inRange);

  const perDayRows = await db
    .select({ day: manilaDay, value: sql<number>`count(*)::int` })
    .from(orders)
    .where(inRange)
    .groupBy(manilaDay);
  const firstDay = perDayRows.map((r) => r.day).sort()[0];
  const daysFrom = start ?? (firstDay ? new Date(`${firstDay}T00:00:00+08:00`) : null);

  const hours = await db
    .select({ hour: manilaHour, value: sql<number>`count(*)::int` })
    .from(orders)
    .where(inRange)
    .groupBy(manilaHour);

  const split = (col: SQL | typeof orders.fulfilment | typeof orders.paymentMethod) =>
    db
      .select({ key: sql<string>`${col}`, value: sql<number>`count(*)::int` })
      .from(orders)
      .where(inRange)
      .groupBy(sql`${col}`);

  const [fulfilment, payment] = await Promise.all([
    split(orders.fulfilment),
    split(orders.paymentMethod),
  ]);
  const deliveryOnly = and(inRange, eq(orders.fulfilment, "delivery"));
  const byCity = await db
    .select({ key: sql<string>`${orders.deliveryCity}`, value: sql<number>`count(*)::int` })
    .from(orders)
    .where(deliveryOnly)
    .groupBy(orders.deliveryCity)
    .orderBy(desc(sql`count(*)`))
    .limit(8);
  const byLabel = await db
    .select({ key: sql<string>`${orders.deliveryLabel}`, value: sql<number>`count(*)::int` })
    .from(orders)
    .where(deliveryOnly)
    .groupBy(orders.deliveryLabel);
  const byBranch = await db
    .select({ key: sql<string>`${orders.branchId}`, value: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(inRange, eq(orders.fulfilment, "pickup")))
    .groupBy(orders.branchId);

  // Drinks (weighted by quantity).
  const [drinkTotals] = await db
    .select({
      drinks: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
      kcal: sql<number>`coalesce(sum(${orderItems.kcal} * ${orderItems.quantity}), 0)::float`,
      sugar: sql<number>`coalesce(sum(${orderItems.sugar} * ${orderItems.quantity}), 0)::float`,
      caffeine: sql<number>`coalesce(sum(${orderItems.caffeine} * ${orderItems.quantity}), 0)::float`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inRange);
  const drinks = n(drinkTotals?.drinks);

  const ingredients = await db
    .select({
      group: orderItemIngredients.group,
      key: orderItemIngredients.ingredientKey,
      unit: orderItemIngredients.unit,
      units: sql<number>`sum(${orderItemIngredients.amount} * ${orderItems.quantity})::float`,
      drinks: sql<number>`sum(${orderItems.quantity})::int`,
    })
    .from(orderItemIngredients)
    .innerJoin(orderItems, eq(orderItems.id, orderItemIngredients.orderItemId))
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inRange)
    .groupBy(
      orderItemIngredients.group,
      orderItemIngredients.ingredientKey,
      orderItemIngredients.unit,
    );

  // Per base preset: drinks and summed base settings, rolled up to categories in JS.
  const baseId = sql<string>`${orderItems.recipe}->>'baseId'`;
  const perBase = await db
    .select({
      baseId,
      drinks: sql<number>`sum(${orderItems.quantity})::int`,
      water: sql<number>`sum((${orderItems.recipe}->>'waterMl')::int * ${orderItems.quantity})::float`,
      concentrate: sql<number>`sum((${orderItems.recipe}->>'concentrateMl')::int * ${orderItems.quantity})::float`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inRange)
    .groupBy(baseId);

  // Customers, sign-ups, repeat rate, levels, badges.
  const signupWeek = sql<string>`to_char(date_trunc('week', ${user.createdAt}), 'YYYY-MM-DD')`;
  const signups = await db
    .select({ week: signupWeek, value: sql<number>`count(*)::int` })
    .from(user)
    .where(start ? gte(user.createdAt, start) : undefined)
    .groupBy(signupWeek)
    .orderBy(signupWeek);
  const perCustomer = db
    .select({ userId: orders.userId, c: sql<number>`count(*)`.as("c") })
    .from(orders)
    .where(inRange)
    .groupBy(orders.userId)
    .as("per_customer");
  const [repeat] = await db
    .select({
      buyers: sql<number>`count(*)::int`,
      repeaters: sql<number>`count(*) filter (where ${perCustomer.c} >= 2)::int`,
    })
    .from(perCustomer);
  const exps = await db.select({ exp: profiles.exp }).from(profiles);
  const badgeRows = await db
    .select({ key: userBadges.badgeKey, value: sql<number>`count(*)::int` })
    .from(userBadges)
    .where(start ? gte(userBadges.unlockedAt, start) : undefined)
    .groupBy(userBadges.badgeKey);
  const [{ users: totalUsers }] = (await db
    .select({ users: sql<number>`count(*)::int` })
    .from(user)) as [{ users: number }];

  // Roll-ups in JS.
  const dairyAvg = ingredients
    .filter((i) => i.group === "dairy")
    .map((i) => ({ key: i.key, avgMl: safeDiv(n(i.units), n(i.drinks)), drinks: n(i.drinks) }));
  const syrupUnits = ingredients
    .filter((i) => i.group === "syrup")
    .reduce((a, i) => a + n(i.units), 0);
  const addOns = ingredients
    .filter((i) => i.group === "syrup" || i.group === "foam" || i.group === "topping")
    .map((i) => ({
      group: i.group,
      key: i.key,
      unit: i.unit,
      units: n(i.units),
      share: safeDiv(n(i.drinks), drinks),
    }))
    .sort((a, b) => b.share - a.share);

  const categories = new Map<string, { drinks: number; water: number; concentrate: number }>();
  const presets = perBase
    .map((p) => {
      const preset = getPreset(p.baseId);
      const cat = preset?.category ?? "other";
      const c = categories.get(cat) ?? { drinks: 0, water: 0, concentrate: 0 };
      c.drinks += n(p.drinks);
      c.water += n(p.water);
      c.concentrate += n(p.concentrate);
      categories.set(cat, c);
      return { name: preset?.name ?? p.baseId, drinks: n(p.drinks) };
    })
    .sort((a, b) => b.drinks - a.drinks);
  const allWater = perBase.reduce((a, p) => a + n(p.water), 0);
  const allConcentrate = perBase.reduce((a, p) => a + n(p.concentrate), 0);

  const levelCounts = new Map<number, number>();
  for (const { exp } of exps) {
    const lvl = levelForExp(exp).level;
    levelCounts.set(lvl, (levelCounts.get(lvl) ?? 0) + 1);
  }

  return {
    kpi: {
      orders: n(kpi?.orders),
      gross: n(kpi?.gross),
      vatable: n(kpi?.vatable),
      vat: n(kpi?.vat),
      aov: Math.round(safeDiv(n(kpi?.gross), n(kpi?.orders))),
      beansRedeemed: n(kpi?.beans),
      customers: n(kpi?.customers),
      totalUsers,
    },
    perDay: daysFrom
      ? fillDays(
          perDayRows.map((r) => ({ day: r.day, value: n(r.value) })),
          daysFrom,
          now,
        )
      : [],
    peakHours: fillHours(hours.map((h) => ({ hour: n(h.hour), value: n(h.value) }))),
    fulfilment: fulfilment.map((r) => ({ key: r.key, value: n(r.value) })),
    payment: payment.map((r) => ({ key: r.key, value: n(r.value) })),
    byCity: byCity.map((r) => ({ key: r.key ?? "Unknown", value: n(r.value) })),
    byLabel: byLabel.map((r) => ({ key: r.key ?? "other", value: n(r.value) })),
    byBranch: byBranch.map((r) => ({ key: r.key ?? "", value: n(r.value) })),
    drinks,
    avgMacros: {
      kcal: Math.round(safeDiv(n(drinkTotals?.kcal), drinks)),
      sugar: safeDiv(n(drinkTotals?.sugar), drinks),
      caffeine: Math.round(safeDiv(n(drinkTotals?.caffeine), drinks)),
    },
    addOns,
    baseSettings: {
      overall: {
        water: safeDiv(allWater, drinks),
        concentrate: safeDiv(allConcentrate, drinks),
        syrup: safeDiv(syrupUnits, drinks),
      },
      dairy: dairyAvg.sort((a, b) => b.drinks - a.drinks),
      byCategory: CATEGORIES.map((c) => {
        const v = categories.get(c.id);
        return {
          label: c.label,
          drinks: v?.drinks ?? 0,
          water: safeDiv(v?.water ?? 0, v?.drinks ?? 0),
          concentrate: safeDiv(v?.concentrate ?? 0, v?.drinks ?? 0),
        };
      }),
    },
    presets: presets.slice(0, 8),
    categories: CATEGORIES.map((c) => ({ key: c.label, value: categories.get(c.id)?.drinks ?? 0 })),
    signups: signups.map((s) => ({ key: s.week, value: n(s.value) })),
    repeatRate: safeDiv(n(repeat?.repeaters), n(repeat?.buyers)),
    levels: Array.from({ length: 10 }, (_, i) => ({
      key: `L${i + 1}`,
      value: levelCounts.get(i + 1) ?? 0,
    })),
    badges: badgeRows.map((b) => ({ key: b.key, value: n(b.value) })),
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
