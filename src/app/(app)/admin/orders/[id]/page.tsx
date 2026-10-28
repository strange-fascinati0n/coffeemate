// Admin order detail: items with full recipes and the advance button.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CupIllustration } from "@/components/cup-illustration";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { AdvanceButton } from "@/features/admin/components/advance-button";
import type { Recipe } from "@/features/builder/catalog";
import { formatAmount, ingredientRows } from "@/features/builder/recipe";
import { branchName, estimatePickup, PAYMENT_LABEL } from "@/features/checkout/service";
import { placeTitle } from "@/features/locations/service";
import { OrderProgress, StatusChip } from "@/features/orders/components/order-status";
import { getOrderForAdmin } from "@/features/orders/queries";
import { advanceLabel } from "@/features/orders/service";
import { formatDateTime, formatMoney, formatTime } from "@/lib/format";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Admin order" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requirePermission("admin.orders.manage");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const order = await getOrderForAdmin(id);
  if (!order) notFound();
  const label = advanceLabel(order.status, order.fulfilment);
  const drinks = order.items.reduce((a, i) => a + i.quantity, 0);
  const readyBy = order.scheduledFor ?? estimatePickup(order.createdAt, drinks);

  return (
    <>
      <PageHeader
        title={order.code}
        subtitle={`${order.customerName} · ${formatDateTime(order.createdAt)}`}
        actions={
          <Button asChild variant="ghost" className="h-11">
            <Link href="/admin/orders">Back to orders</Link>
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="space-y-4">
          <section className="glass space-y-4 rounded-3xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusChip status={order.status} fulfilment={order.fulfilment} />
              <span className="font-mono text-sm">Pick-up code {order.pickupCode}</span>
            </div>
            <OrderProgress status={order.status} fulfilment={order.fulfilment} />
            {label ? <AdvanceButton orderId={order.id} label={label} /> : null}
          </section>
          <ul className="space-y-3">
            {order.items.map((item) => (
              <li key={item.id} className="glass flex gap-3 rounded-3xl border p-3">
                <CupIllustration
                  recipe={item.recipe as Recipe}
                  size={72}
                  animate={false}
                  idPrefix={`ao-${item.id}`}
                  title={item.name}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">
                    {item.quantity} × {item.name}
                  </p>
                  <ul className="mt-1 grid gap-x-4 text-xs text-muted-foreground sm:grid-cols-2">
                    {ingredientRows(item.recipe as Recipe).map((r) => (
                      <li key={`${r.group}-${r.key}`} className="flex justify-between gap-2">
                        <span>{r.label}</span>
                        <span className="tabular-nums">{formatAmount(r.amount, r.unit)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <aside className="glass space-y-2 rounded-3xl border p-4 text-sm">
          <h2 className="font-semibold">
            {order.fulfilment === "pickup" ? "Pick-up" : "Delivery"}
          </h2>
          {order.fulfilment === "pickup" ? (
            <p className="text-muted-foreground">
              {branchName(order.branchId)} · {order.scheduledFor ? "scheduled" : "ready by"}{" "}
              {formatTime(readyBy)}
            </p>
          ) : (
            <p className="break-words text-muted-foreground">
              {placeTitle(order.deliveryName ?? "", order.deliveryLabel ?? "other")} ·{" "}
              {order.deliveryAddressLine}, {order.deliveryBarangay}, {order.deliveryCity}
              {order.deliveryLandmark ? ` · ${order.deliveryLandmark}` : ""}
            </p>
          )}
          <div className="space-y-1 border-t pt-2 tabular-nums">
            <p className="flex justify-between">
              <span className="text-muted-foreground">Total</span>{" "}
              {formatMoney(order.totalCentavos)}
            </p>
            <p className="flex justify-between">
              <span className="text-muted-foreground">Amount paid</span>{" "}
              {formatMoney(order.amountDueCentavos)}
            </p>
            <p className="flex justify-between">
              <span className="text-muted-foreground">Payment</span>{" "}
              {PAYMENT_LABEL[order.paymentMethod]}
            </p>
            {order.beansApplied ? (
              <p className="flex justify-between">
                <span className="text-muted-foreground">Beans used</span> {order.beansApplied}
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </>
  );
}
