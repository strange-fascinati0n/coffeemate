// Order tracking: 4-step progress and the drinks; refreshes every 15 s.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CupIllustration } from "@/components/cup-illustration";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import type { Recipe } from "@/features/builder/catalog";
import { recipeSummary } from "@/features/builder/recipe";
import { branchName, estimatePickup } from "@/features/checkout/service";
import { AutoRefresh } from "@/features/orders/components/auto-refresh";
import { OrderProgress, StatusChip } from "@/features/orders/components/order-status";
import { getOwnOrder } from "@/features/orders/queries";
import { formatDateTime, formatMoney, formatTime } from "@/lib/format";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const user = await requirePermission("order.viewOwn");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const order = await getOwnOrder(user.id, id);
  if (!order) notFound();
  const drinks = order.items.reduce((a, i) => a + i.quantity, 0);
  const readyBy = order.scheduledFor ?? estimatePickup(order.createdAt, drinks);

  return (
    <>
      <AutoRefresh active={order.status !== "completed"} />
      <PageHeader
        title={order.code}
        subtitle={formatDateTime(order.createdAt)}
        actions={
          <Button asChild variant="outline" className="h-11">
            <Link href={`/orders/${order.id}/receipt`}>Receipt</Link>
          </Button>
        }
      />
      <div className="space-y-4">
        <section className="glass space-y-4 rounded-3xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusChip status={order.status} fulfilment={order.fulfilment} />
            <span className="text-sm text-muted-foreground">
              {order.fulfilment === "pickup"
                ? `${branchName(order.branchId)} · ${order.scheduledFor ? "scheduled" : "ready by"} ${formatTime(readyBy)}`
                : `Delivery to ${order.deliveryName}, ${order.deliveryCity}`}
            </span>
          </div>
          <OrderProgress status={order.status} fulfilment={order.fulfilment} />
          {order.status !== "completed" ? (
            <p className="text-xs text-muted-foreground">
              This page updates by itself every 15 seconds.
            </p>
          ) : null}
        </section>
        <ul className="grid gap-3 sm:grid-cols-2">
          {order.items.map((item) => (
            <li key={item.id} className="glass flex gap-3 rounded-3xl border p-3">
              <CupIllustration
                recipe={item.recipe as Recipe}
                size={64}
                animate={false}
                idPrefix={`o-${item.id}`}
                title={item.name}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {item.quantity} × {item.name}
                </p>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {recipeSummary(item.recipe as Recipe)}
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {formatMoney(item.unitPriceCentavos * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
