// Admin orders queue: filter by status, search by order or pick-up code.
import { ChevronRight, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Input } from "@/components/ui/input";
import { listOrdersForAdmin } from "@/features/admin/queries";
import { StatusChip } from "@/features/orders/components/order-status";
import { formatDateTime, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requirePermission } from "@/server/authz";
import type { OrderStatus } from "@/server/db/schema/orders";

export const metadata: Metadata = { title: "Admin orders" };

const FILTERS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "placed", label: "Placed" },
  { value: "brewing", label: "Brewing" },
  { value: "ready", label: "Ready" },
  { value: "out_for_delivery", label: "On the way" },
  { value: "completed", label: "Completed" },
];

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requirePermission("admin.orders.manage");
  const params = await searchParams;
  const status = FILTERS.find((f) => f.value === params.status && f.value !== "all")?.value as
    OrderStatus | undefined;
  const q = typeof params.q === "string" ? params.q.slice(0, 20) : "";
  const rows = await listOrdersForAdmin({ status, q });
  const qs = (s: string) =>
    `/admin/orders?${new URLSearchParams({ ...(s !== "all" ? { status: s } : {}), ...(q ? { q } : {}) })}`;

  return (
    <>
      <PageHeader title="Orders" subtitle={`${rows.length} shown`} />
      <div className="mb-4 space-y-3">
        <nav
          aria-label="Filter by status"
          className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {FILTERS.map((f) => {
            const active = (status ?? "all") === f.value;
            return (
              <Link
                key={f.value}
                href={qs(f.value)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium",
                  active ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                )}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
        <form role="search" className="relative max-w-md">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Order code (CM-0001) or pick-up code"
            aria-label="Search orders"
            className="h-11 pl-9 text-base"
            autoCapitalize="characters"
          />
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="glass rounded-3xl border p-6 text-muted-foreground">No orders match.</p>
      ) : (
        <ul className="glass divide-y overflow-hidden rounded-3xl border">
          {rows.map((o) => (
            <li key={o.id}>
              <Link
                href={`/admin/orders/${o.id}`}
                className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-accent/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold">{o.code}</span>
                    <StatusChip status={o.status} fulfilment={o.fulfilment} />
                  </p>
                  <p className="truncate text-sm">{o.customerName}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.fulfilment === "pickup" ? "Pick-up" : "Delivery"} ·{" "}
                    {formatDateTime(o.createdAt)} · {o.pickupCode}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatMoney(o.totalCentavos)}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
