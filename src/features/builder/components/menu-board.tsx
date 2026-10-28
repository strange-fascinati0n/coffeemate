// Menu board: 5 category tabs and the preset cards with prices.
"use client";

import { CupIllustration } from "@/components/cup-illustration";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CATEGORIES, defaultRecipe, PRESETS, type CategoryId } from "../catalog";

export function MenuBoard({
  category,
  setCategory,
  selected,
  onChoose,
}: {
  category: CategoryId;
  setCategory: (c: CategoryId) => void;
  selected: string | null;
  onChoose: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Pick a drink to start</h2>
      <div
        role="tablist"
        aria-label="Categories"
        className="-mx-1 no-scrollbar flex gap-1.5 overflow-x-auto px-1"
      >
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={category === c.id}
            onClick={() => setCategory(c.id)}
            className={cn(
              "min-h-11 shrink-0 rounded-full px-4 text-sm font-medium transition-colors",
              category === c.id
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {PRESETS.filter((p) => p.category === category).map((p) => {
          const active = selected === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChoose(p.id)}
              className={cn(
                "flex min-h-28 flex-col items-center gap-1 rounded-2xl border p-2 text-center transition-all",
                active
                  ? "border-primary bg-primary/10 ring-2 ring-primary/40"
                  : "bg-card-solid/60 hover:border-primary/40",
              )}
            >
              <CupIllustration
                recipe={defaultRecipe(p.id)}
                size={52}
                animate={false}
                idPrefix={`p-${p.id}`}
                title=""
              />
              <span className="line-clamp-2 text-xs leading-tight font-medium">{p.name}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {formatMoney(p.priceCentavos)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
