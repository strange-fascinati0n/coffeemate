// Stylized receipt: items, VAT lines, payment, macros, rewards and QR.
import { Coffee } from "lucide-react";
import QRCode from "qrcode";
import type { Recipe } from "@/features/builder/catalog";
import { sumMacros, type Macros } from "@/features/builder/nutrition";
import { recipeSummary } from "@/features/builder/recipe";
import { branchName, estimatePickup, PAYMENT_LABEL } from "@/features/checkout/service";
import { placeTitle } from "@/features/locations/service";
import { levelForExp } from "@/features/rewards/levels";
import { beansValueCentavos } from "@/features/rewards/service";
import { formatDate, formatDateTime, formatMoney, formatTime, plural } from "@/lib/format";
import type { OrderWithItems } from "../queries";
import { qrPayload, statusLabel } from "../service";

function macrosOf(item: OrderWithItems["items"][number]): Macros {
  return {
    kcal: item.kcal,
    carbsG: item.carbs,
    fatG: item.fat,
    proteinG: item.protein,
    sugarG: item.sugar,
    caffeineMg: item.caffeine,
  };
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={
        strong ? "flex justify-between gap-3 text-base font-semibold" : "flex justify-between gap-3"
      }
    >
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

export async function ReceiptCard({ order, exp }: { order: OrderWithItems; exp: number }) {
  const qr = await QRCode.toString(qrPayload(order.code, order.pickupCode), {
    type: "svg",
    margin: 1,
    width: 160,
    color: { dark: "#1c100b", light: "#ffffff" },
  });
  const drinkCount = order.items.reduce((a, i) => a + i.quantity, 0);
  const totalMacros = sumMacros(
    order.items.map((i) => ({ macros: macrosOf(i), quantity: i.quantity })),
  );
  const level = levelForExp(exp);
  const readyBy = order.scheduledFor ?? estimatePickup(order.createdAt, drinkCount);

  return (
    <article
      className="glass mx-auto max-w-md space-y-4 rounded-3xl border p-5 text-sm"
      aria-label={`Receipt ${order.code}`}
    >
      <header className="flex items-start justify-between gap-3 border-b border-dashed pb-4">
        <div>
          <p className="flex items-center gap-1.5 text-lg font-semibold">
            <Coffee className="size-5 text-brand-ink" aria-hidden /> CoffeeMate
          </p>
          <p className="text-muted-foreground">{formatDateTime(order.createdAt)}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-base font-semibold">{order.code}</p>
          <p className="text-xs text-muted-foreground">
            {statusLabel(order.status, order.fulfilment)}
          </p>
        </div>
      </header>

      <section className="space-y-1">
        {order.fulfilment === "pickup" ? (
          <>
            <p className="font-medium">Pick-up · {branchName(order.branchId)}</p>
            <p className="text-muted-foreground">
              {order.scheduledFor ? "Scheduled for" : "Ready by"} {formatTime(readyBy)},{" "}
              {formatDate(readyBy)}
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">
              Delivery · {placeTitle(order.deliveryName ?? "", order.deliveryLabel ?? "other")}
            </p>
            <p className="break-words text-muted-foreground">
              {order.deliveryAddressLine}, {order.deliveryBarangay}, {order.deliveryCity}
            </p>
          </>
        )}
      </section>

      <section className="space-y-3 border-t border-dashed pt-4">
        {order.items.map((item) => (
          <div key={item.id} className="space-y-0.5">
            <div className="flex justify-between gap-3 font-medium">
              <span className="break-words">
                {item.quantity} × {item.name}
              </span>
              <span className="shrink-0 tabular-nums">
                {formatMoney(item.unitPriceCentavos * item.quantity)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {recipeSummary(item.recipe as Recipe, 4)}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {item.kcal} kcal · {item.sugar.toFixed(1)} g sugar · {item.caffeine} mg caffeine per
              drink
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-1 border-t border-dashed pt-4">
        <Line
          label={`Subtotal · ${plural(drinkCount, "drink")}`}
          value={formatMoney(order.itemsSubtotalCentavos)}
        />
        {order.levelDiscountCentavos > 0 ? (
          <Line label="Level perk" value={`−${formatMoney(order.levelDiscountCentavos)}`} />
        ) : null}
        {order.deliveryFeeCentavos > 0 ? (
          <Line label="Delivery fee" value={formatMoney(order.deliveryFeeCentavos)} />
        ) : null}
        <Line label="Total" value={formatMoney(order.totalCentavos)} strong />
        <p className="text-xs text-muted-foreground tabular-nums">
          VATable sales {formatMoney(order.vatableSalesCentavos)} / VAT 12%{" "}
          {formatMoney(order.vatCentavos)}
        </p>
        {order.beansApplied > 0 ? (
          <Line
            label={`Coffee Beans (${order.beansApplied})`}
            value={`−${formatMoney(beansValueCentavos(order.beansApplied))}`}
          />
        ) : null}
        <Line
          label={`Paid · ${PAYMENT_LABEL[order.paymentMethod]}${order.maskedPhone ? ` ••${order.maskedPhone}` : ""}`}
          value={formatMoney(order.amountDueCentavos)}
        />
        <p className="text-xs text-muted-foreground">Demo, no real payment.</p>
      </section>

      <section className="grid grid-cols-3 gap-2 border-t border-dashed pt-4 text-center">
        <div className="rounded-xl bg-muted/60 p-2">
          <p className="text-[11px] text-muted-foreground">Total kcal</p>
          <p className="font-semibold tabular-nums">{totalMacros.kcal}</p>
        </div>
        <div className="rounded-xl bg-muted/60 p-2">
          <p className="text-[11px] text-muted-foreground">Sugar</p>
          <p className="font-semibold tabular-nums">{totalMacros.sugarG.toFixed(1)} g</p>
        </div>
        <div className="rounded-xl bg-muted/60 p-2">
          <p className="text-[11px] text-muted-foreground">Caffeine</p>
          <p className="font-semibold tabular-nums">{totalMacros.caffeineMg} mg</p>
        </div>
      </section>

      <section className="space-y-2 border-t border-dashed pt-4">
        <div className="flex justify-between gap-3">
          <span>+{order.expEarned} EXP</span>
          <span>+{order.beansEarned} Beans</span>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>
              Level {level.level} · {level.title}
            </span>
            <span>{level.expToNext !== null ? `${level.expToNext} EXP to go` : "Max level"}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${Math.round(level.progress * 100)}%` }}
            />
          </div>
        </div>
      </section>

      <section className="flex flex-col items-center gap-1 border-t border-dashed pt-4">
        <div
          className="size-40 overflow-hidden rounded-xl bg-white p-1 [&>svg]:block [&>svg]:size-full"
          role="img"
          aria-label={`QR code for order ${order.code}`}
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="text-xs text-muted-foreground">
          {order.fulfilment === "pickup" ? "Pick-up code" : "Handoff code"}
        </p>
        <p className="pl-[0.3em] font-mono text-xl font-semibold tracking-[0.3em]">
          {order.pickupCode}
        </p>
      </section>
    </article>
  );
}
