// Order reads for customers (own orders only) and admins.
import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { orderItems, orders, user } from "@/server/db/schema";

export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
export type OrderWithItems = OrderRow & { items: OrderItemRow[]; customerName?: string };

export async function listOwnOrders(userId: string, limit = 50) {
  return db
    .select({
      id: orders.id,
      code: orders.code,
      status: orders.status,
      fulfilment: orders.fulfilment,
      totalCentavos: orders.totalCentavos,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

async function withItems(order: OrderRow | undefined): Promise<OrderWithItems | null> {
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.createdAt));
  return { ...order, items };
}

/** Returns null for someone else's order, so the page shows a 404. */
export async function getOwnOrder(userId: string, orderId: string): Promise<OrderWithItems | null> {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  return withItems(order);
}

export async function getOrderForAdmin(orderId: string): Promise<OrderWithItems | null> {
  const [row] = await db
    .select({ order: orders, customerName: user.name })
    .from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .where(eq(orders.id, orderId));
  if (!row) return null;
  const full = await withItems(row.order);
  return full ? { ...full, customerName: row.customerName } : null;
}

/** Recent ordered drinks (newest first) for the "Order again" picker. */
export async function recentOrderedDrinks(userId: string, limit = 30) {
  const rows = await db
    .select({ name: orderItems.name, recipe: orderItems.recipe, createdAt: orderItems.createdAt })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orderItems.createdAt))
    .limit(limit);
  return rows;
}
