// Admin action: advance an order to its next status.
"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { nextStatus } from "@/features/orders/service";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { requirePermission } from "@/server/authz";
import { db } from "@/server/db";
import { orders } from "@/server/db/schema";

export async function advanceOrderAction(
  orderId: string,
): Promise<ActionResult<{ status: string }>> {
  await requirePermission("admin.orders.manage");
  if (!z.uuid().safeParse(orderId).success) return fail();
  const [order] = await db
    .select({ status: orders.status, fulfilment: orders.fulfilment })
    .from(orders)
    .where(eq(orders.id, orderId));
  if (!order) return fail("That order no longer exists.");
  const next = nextStatus(order.status, order.fulfilment);
  if (!next) return fail("This order is already completed.");
  // Only move from the status we read, so two admins can't skip a step.
  const updated = await db
    .update(orders)
    .set({ status: next })
    .where(and(eq(orders.id, orderId), eq(orders.status, order.status)))
    .returning({ status: orders.status });
  if (!updated.length) return fail("Someone else just updated this order. Refresh and try again.");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/orders/${orderId}`);
  return ok({ status: next });
}
