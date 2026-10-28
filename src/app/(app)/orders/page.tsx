// Orders list: code, date, status and total.
import { ChevronRight, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StatusChip } from "@/features/orders/components/order-status";
import { listOwnOrders } from "@/features/orders/queries";
import { formatDate, formatMoney } from "@/lib/format";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const user = await requirePermission("order.viewOwn");
  const orders = await listOwnOrders(user.id);

  return (
    <>
      <PageHeader title="Orders" />
      {orders.length === 0 ? (
        <div className="glass flex flex-col items-center gap-4 rounded-3xl border p-8 text-center">
          <ReceiptText className="size-10 text-muted-foreground" aria-hidden />
          <p className="text-lg font-medium">No orders yet. Build your first drink.</p>
          <Button asChild size="lg" className="h-12">
            <Link href="/build">Build a drink</Link>
          </Button>
        </div>
      ) : (
        <ul className="glass divide-y overflow-hidden rounded-3xl border">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/orders/${o.id}`}
                className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-accent/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono font-semibold">{o.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(o.createdAt)} · {o.fulfilment === "pickup" ? "Pick-up" : "Delivery"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-semibold tabular-nums">{formatMoney(o.totalCentavos)}</span>
                  <StatusChip status={o.status} fulfilment={o.fulfilment} />
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
