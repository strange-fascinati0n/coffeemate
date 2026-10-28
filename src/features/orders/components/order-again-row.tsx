// Home "Order again" row: one-tap reorder of recent drinks.
"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CupIllustration } from "@/components/cup-illustration";
import { Button } from "@/components/ui/button";
import type { Recipe } from "@/features/builder/catalog";
import { priceRecipe } from "@/features/builder/pricing";
import { validateRecipe } from "@/features/builder/recipe";
import { tray } from "@/features/checkout/tray-store";
import { formatMoney } from "@/lib/format";

export type AgainItem = { key: string; name: string; recipe: Recipe; creationId?: string };

export function OrderAgainRow({ items, level }: { items: AgainItem[]; level: number }) {
  const router = useRouter();
  return (
    <ul className="-mx-4 no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
      {items.map((item) => {
        const check = validateRecipe(item.recipe, { level });
        return (
          <li
            key={item.key}
            className="glass flex w-56 shrink-0 snap-start flex-col gap-2 rounded-3xl border p-3 sm:w-auto"
          >
            <div className="flex items-center gap-3">
              <CupIllustration
                recipe={check.ok ? check.recipe : null}
                size={56}
                animate={false}
                idPrefix={`a-${item.key}`}
                title={item.name}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {check.ok ? formatMoney(priceRecipe(check.recipe)) : "Needs an update"}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              className="h-11"
              onClick={() => {
                if (!check.ok) {
                  toast("This drink needs an update");
                  router.push(
                    item.creationId ? `/build?creation=${item.creationId}&update=1` : "/build",
                  );
                  return;
                }
                tray.add(item.name, check.recipe);
                router.push("/tray");
              }}
            >
              <Plus aria-hidden />
              Reorder
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
