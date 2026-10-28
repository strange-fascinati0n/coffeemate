// Tray screen: drink lines with quantity steppers, subtotal and checkout.
"use client";

import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CupIllustration } from "@/components/cup-illustration";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { priceRecipe } from "@/features/builder/pricing";
import { recipeSummary, validateRecipe } from "@/features/builder/recipe";
import { formatMoney, plural } from "@/lib/format";
import { MAX_LINE_QTY, tray, useTray } from "../tray-store";

const noop = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function TrayView({ level }: { level: number }) {
  const lines = useTray();
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="glass flex flex-col items-center gap-4 rounded-3xl border p-8 text-center">
        <ShoppingBag className="size-10 text-muted-foreground" aria-hidden />
        <p className="text-lg font-medium">Your tray is empty.</p>
        <Button asChild size="lg" className="h-12">
          <Link href="/build">Build a drink</Link>
        </Button>
      </div>
    );
  }

  const priced = lines.map((l) => {
    const check = validateRecipe(l.recipe, { level });
    return { ...l, valid: check.ok, unit: check.ok ? priceRecipe(check.recipe) : 0 };
  });
  const invalid = priced.some((l) => !l.valid);
  const count = priced.reduce((a, l) => a + l.quantity, 0);
  const subtotal = priced.reduce((a, l) => a + l.unit * l.quantity, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
      <ul className="space-y-3">
        {priced.map((l) => (
          <li key={l.id} className="glass flex gap-3 rounded-3xl border p-3">
            <div className="shrink-0">
              <CupIllustration
                recipe={l.valid ? l.recipe : null}
                size={64}
                animate={false}
                idPrefix={`t-${l.id}`}
                title={l.name}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {l.valid ? recipeSummary(l.recipe) : "This drink needs an update"}
                  </p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">
                  {l.valid ? formatMoney(l.unit * l.quantity) : "—"}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11 rounded-full"
                    aria-label={`One less ${l.name}`}
                    disabled={l.quantity <= 1}
                    onClick={() => tray.setQuantity(l.id, l.quantity - 1)}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <span className="w-8 text-center font-medium tabular-nums" aria-live="polite">
                    {l.quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11 rounded-full"
                    aria-label={`One more ${l.name}`}
                    disabled={l.quantity >= MAX_LINE_QTY}
                    onClick={() => tray.setQuantity(l.id, l.quantity + 1)}
                  >
                    <Plus aria-hidden />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  className="h-11 text-muted-foreground"
                  onClick={() => tray.remove(l.id)}
                >
                  <Trash2 aria-hidden />
                  Remove
                </Button>
              </div>
              {!l.valid ? (
                <Button asChild variant="link" className="h-auto p-0 text-brand-ink">
                  <Link href="/build">Rebuild this drink</Link>
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <aside className="glass space-y-3 rounded-3xl border p-4 lg:sticky lg:top-20">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal · {plural(count, "drink")}</span>
          <span className="font-semibold tabular-nums">{formatMoney(subtotal)}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Prices include 12% VAT. Delivery fee and Beans are applied at checkout.
        </p>
        {invalid ? (
          <p className="text-sm text-destructive">
            Remove or rebuild the drinks that need an update.
          </p>
        ) : null}
        <Button asChild={!invalid} size="lg" className="h-12 w-full text-base" disabled={invalid}>
          {invalid ? <span>Checkout</span> : <Link href="/checkout">Checkout</Link>}
        </Button>
        <Button asChild variant="ghost" className="h-11 w-full">
          <Link href="/build">Add another drink</Link>
        </Button>
      </aside>
    </div>
  );
}
