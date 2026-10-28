// Station pieces: machine, pantry, shelf ring, stage rail, bubble, ghost.
"use client";

import { Check, Droplets, Lock, Thermometer } from "lucide-react";
import type { PointerEvent, ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";
import type { Preset, Recipe } from "../catalog";
import { lockLabel, premiumLabel } from "../labels";
import {
  ALL_ITEMS,
  amountText,
  itemAmount,
  itemId,
  itemMeta,
  lockedLevel,
  stageRail,
  type PantryItem,
  type StageId,
  type StationItem,
} from "../station";
import type { Ghost } from "../hooks/use-drag-pour";
import { CATEGORY_ICON, ItemArt, PantryArt } from "./station-art";

type BindProps = {
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  onClick: () => void;
  onContextMenu: (e: { preventDefault: () => void }) => void;
  onDragStart: (e: { preventDefault: () => void }) => void;
};

/** Shared classes for draggable equipment (no selection, no iOS callout). */
export const DRAGGABLE =
  "select-none [-webkit-touch-callout:none] [-webkit-user-select:none] touch-pan-x";
/** For items that drag in any direction (the ring does not scroll). */
const DRAGGABLE_ANY =
  "select-none [-webkit-touch-callout:none] [-webkit-user-select:none] touch-none";

// ---- Machine -------------------------------------------------------------------

type HoldProps = {
  onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
  onPointerLeave: () => void;
  onClick: () => void;
  onContextMenu: (e: { preventDefault: () => void }) => void;
};

export function Machine({
  preset,
  loadedItem,
  hopperRef,
  hopperHot,
  water,
  concentrate,
  waterPouring,
  concentratePouring,
  concentrateReady,
  disabled,
  pulseKey,
}: {
  preset: Preset | undefined;
  loadedItem: PantryItem | null;
  hopperRef: Ref<HTMLDivElement>;
  hopperHot: boolean;
  water: HoldProps;
  concentrate: HoldProps;
  waterPouring: boolean;
  concentratePouring: boolean;
  concentrateReady: boolean;
  disabled: boolean;
  pulseKey: number;
}) {
  const label = preset ? CONCENTRATE_LABEL(preset) : "Concentrate";
  return (
    <div
      key={pulseKey}
      className={cn(
        "grid grid-cols-2 gap-2 rounded-2xl border bg-[color-mix(in_oklab,var(--card-solid)_80%,var(--muted))] p-2 wide:flex wide:flex-col",
        pulseKey > 0 && "animate-[cm-pop_420ms_ease-out]",
      )}
      aria-label="Coffee machine"
      role="group"
    >
      <div
        ref={hopperRef}
        className={cn(
          "col-span-2 flex min-h-14 items-center gap-2 rounded-xl border-2 border-dashed px-2 transition-colors",
          hopperHot
            ? "border-primary bg-primary/10"
            : loadedItem
              ? "border-success/50"
              : "border-border",
        )}
        aria-live="polite"
      >
        {loadedItem ? (
          <PantryArt item={loadedItem} size={36} />
        ) : (
          <span className="size-9 rounded-lg bg-muted" aria-hidden />
        )}
        <span className="min-w-0 text-xs leading-tight">
          <span className="block font-medium">Hopper</span>
          <span className="line-clamp-2 block text-muted-foreground">
            {loadedItem ? (
              <>
                <Check className="mr-0.5 inline size-3" aria-hidden />
                {loadedItem.label}
              </>
            ) : (
              "Drop beans or tea here"
            )}
          </span>
        </span>
      </div>
      <button
        type="button"
        disabled={disabled}
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-xl bg-secondary px-3 text-sm font-medium select-none [-webkit-touch-callout:none] disabled:opacity-50",
          waterPouring && "ring-2 ring-primary",
        )}
        {...water}
      >
        <Thermometer className="size-4" aria-hidden />
        Hot water
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-disabled={!concentrateReady || disabled}
        title={concentrateReady ? undefined : "Load the hopper first."}
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold select-none [-webkit-touch-callout:none] disabled:opacity-50",
          concentrateReady
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
          concentratePouring && "ring-2 ring-ring",
        )}
        {...concentrate}
      >
        <Droplets className="size-4" aria-hidden />
        <span className="line-clamp-2 text-left leading-tight">{label}</span>
      </button>
      <p className="col-span-2 text-[10px] leading-tight text-muted-foreground">
        Tap for one step, hold to pour.
      </p>
    </div>
  );
}

function CONCENTRATE_LABEL(preset: Preset): string {
  return itemMeta({ group: "concentrate" }, preset).label;
}

// ---- Pantry --------------------------------------------------------------------

export function Pantry({
  items,
  bind,
  disabled,
  loadedKind,
}: {
  items: PantryItem[];
  bind: (p: PantryItem) => BindProps;
  disabled: boolean;
  loadedKind: string | null;
}) {
  return (
    <section aria-label="Pantry" className="min-w-0">
      <h2 className="mb-1 px-1 text-xs font-medium text-muted-foreground">
        Pantry · drag onto the hopper
      </h2>
      <ul className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1">
        {items.map((p, i) => (
          <li key={p.kind} className="shrink-0">
            <button
              type="button"
              disabled={disabled}
              aria-label={`${p.label}${i === 0 && !disabled ? " (this drink's base)" : ""}. Tap or drag to load the hopper.`}
              className={cn(
                DRAGGABLE,
                "flex min-h-11 w-20 flex-col items-center gap-0.5 rounded-2xl border p-1.5 text-center disabled:opacity-40",
                loadedKind === p.kind && "border-success/60 bg-success/10",
                i === 0 && !disabled && loadedKind !== p.kind && "border-primary/50",
              )}
              {...bind(p)}
            >
              <PantryArt item={p} size={40} />
              <span className="line-clamp-2 text-[10px] leading-tight font-medium">{p.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---- Shelf ring ----------------------------------------------------------------

export type ShelfTab = "dairy" | "syrup" | "foam" | "topping";
export const SHELF_TABS: { id: ShelfTab; label: string }[] = [
  { id: "dairy", label: "Milk" },
  { id: "syrup", label: "Syrup" },
  { id: "foam", label: "Foam" },
  { id: "topping", label: "Toppings" },
];

const CORNERS = ["top-0 left-0", "top-0 right-0", "bottom-0 left-0", "bottom-0 right-0"];
/** Ring radius as a share of the table's width. */
const RING_R = 37;

/** Evenly spaced points on the ring, offset half a step so none sits on a corner. */
export function ringPositions(n: number): { left: number; top: number }[] {
  const step = 360 / n;
  return Array.from({ length: n }, (_, i) => {
    const a = ((-90 + step / 2 + i * step) * Math.PI) / 180;
    // Rounded so server and client render the same style string.
    const round = (v: number) => Math.round(v * 100) / 100;
    return { left: round(50 + RING_R * Math.cos(a)), top: round(50 + RING_R * Math.sin(a)) };
  });
}

/** The cup in the middle, the open category's items around it, categories in the corners. */
export function ShelfRing({
  tab,
  setTab,
  recipe,
  level,
  bind,
  disabled,
  activeId,
  children,
}: {
  tab: ShelfTab;
  setTab: (t: ShelfTab) => void;
  recipe: Recipe | null;
  level: number;
  bind: (item: StationItem) => BindProps;
  disabled: boolean;
  activeId: string | null;
  children: ReactNode;
}) {
  const items = ALL_ITEMS.filter((i) => i.group === tab);
  const spots = ringPositions(items.length);
  return (
    <section
      aria-label="Shelf"
      className="relative mx-auto aspect-square w-full max-w-[24rem] wide:max-w-[min(26rem,calc(100dvh-6rem))]"
    >
      <div
        aria-hidden
        className="absolute inset-[6%] rounded-full border border-dashed border-border/70"
      />
      <div role="tablist" aria-label="Shelf" className="contents">
        {SHELF_TABS.map((t, i) => {
          const Icon = CATEGORY_ICON[t.id];
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t.id)}
              className={cn(
                "absolute z-10 flex size-14 flex-col items-center justify-center gap-0.5 rounded-2xl border text-[10px] font-semibold transition-colors",
                CORNERS[i],
                on
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "bg-card-solid/80 text-muted-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {t.label}
            </button>
          );
        })}
      </div>
      <div className="absolute inset-[26%] flex flex-col items-center justify-center">
        {children}
      </div>
      <ul role="tabpanel" aria-label={SHELF_TABS.find((t) => t.id === tab)!.label}>
        {items.map((item, i) => {
          const meta = itemMeta(item);
          const amount = recipe ? itemAmount(recipe, item) : 0;
          const lock =
            lockedLevel(item) !== null && "key" in item
              ? lockLabel(item.key as "mapleDrizzle" | "pumpkinCream", level)
              : null;
          const premium = "key" in item ? premiumLabel(item.key) : null;
          const id = itemId(item);
          return (
            <li
              key={id}
              className="absolute -translate-x-1/2 -translate-y-1/2 motion-safe:animate-[cm-bubble_220ms_ease-out]"
              style={{ left: `${spots[i].left}%`, top: `${spots[i].top}%` }}
            >
              <button
                type="button"
                disabled={disabled}
                aria-label={`${meta.label}${amount ? `, ${amountText(amount, meta.unit)} in the cup` : ""}${lock ? `. ${lock}` : ""}. Tap to add ${amountText(meta.step, meta.unit)}, or drag over the cup to pour.`}
                className={cn(
                  DRAGGABLE_ANY,
                  "relative flex w-[3.6rem] flex-col items-center gap-0.5 rounded-2xl border bg-card-solid/80 p-1 text-center shadow-sm disabled:opacity-40 sm:w-[4.1rem] [&>svg]:size-10 sm:[&>svg]:size-[46px]",
                  amount > 0 && "border-primary/60 bg-primary/10",
                  lock && "opacity-60",
                  activeId === id && "opacity-30",
                )}
                {...bind(item)}
              >
                <ItemArt item={item} size={46} />
                <span className="line-clamp-2 text-[10px] leading-tight font-medium">
                  {meta.label.replace(" (unsweetened)", "").replace(" syrup", "")}
                </span>
                {amount ? (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 text-[9px] font-semibold whitespace-nowrap text-primary-foreground tabular-nums">
                    {amountText(amount, meta.unit)}
                  </span>
                ) : null}
                {lock ? (
                  <span
                    className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-muted"
                    title={lock}
                  >
                    <Lock className="size-3" aria-hidden />
                  </span>
                ) : premium ? (
                  <span
                    className="absolute -right-1.5 -bottom-1 rounded-full bg-gold/25 px-1 text-[9px] font-semibold text-gold-ink"
                    title={`Premium ${premium}`}
                  >
                    {premium.replace(" flat", "")}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- Progress rail ------------------------------------------------------------

export function StageRail({
  recipe,
  onStage,
}: {
  recipe: Recipe | null;
  onStage: (id: StageId, locked: boolean) => void;
}) {
  const stages = stageRail(recipe);
  return (
    <ol className="flex items-center gap-1" aria-label="Progress">
      {stages.map((s, i) => (
        <li key={s.id} className="flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            aria-disabled={s.status === "locked"}
            onClick={() => onStage(s.id, s.status === "locked")}
            className={cn(
              "flex min-h-11 w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[10px] leading-none font-medium sm:min-h-9 sm:flex-row sm:gap-1 sm:rounded-full sm:text-[11px]",
              s.status === "done" && "bg-primary/15 text-brand-ink",
              s.status === "ready" && "bg-muted text-foreground",
              s.status === "locked" && "text-muted-foreground opacity-60",
            )}
          >
            <span
              className={cn(
                "flex size-4 shrink-0 items-center justify-center rounded-full text-[9px]",
                s.status === "done" ? "bg-primary text-primary-foreground" : "border",
              )}
            >
              {s.status === "done" ? (
                <Check className="size-2.5" aria-hidden />
              ) : s.status === "locked" ? (
                <Lock className="size-2.5" aria-hidden />
              ) : (
                s.n
              )}
            </span>
            <span className="max-w-full truncate">{s.label}</span>
            <span className="sr-only">
              {s.status === "done" ? ", done" : s.status === "locked" ? ", locked" : ", ready"}
            </span>
          </button>
          {i < stages.length - 1 ? (
            <span className="hidden h-px w-2 shrink-0 bg-border sm:block" aria-hidden />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

// ---- Speech bubble and ghost --------------------------------------------------

export function SpeechBubble({ text }: { text: string | null }) {
  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none absolute inset-x-2 top-2 z-20 flex justify-center"
    >
      {text ? (
        <p
          key={text}
          className="max-w-xs animate-[cm-bubble_220ms_ease-out] rounded-2xl border bg-popover px-3 py-2 text-center text-sm font-medium text-popover-foreground shadow-lg"
        >
          {text}
        </p>
      ) : null}
    </div>
  );
}

export function DragGhost({
  ghost,
  render,
}: {
  ghost: Ghost | null;
  render: (id: string, tilted: boolean) => ReactNode;
}) {
  if (!ghost) return null;
  const pos = ghost.returning ?? { x: ghost.x, y: ghost.y };
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[60] touch-none"
      style={{
        transform: `translate(${pos.x - 28}px, ${pos.y - 44}px) scale(${ghost.returning ? 0.8 : 1.15})`,
        transition: ghost.returning ? "transform 240ms cubic-bezier(.3,1.4,.5,1)" : "none",
      }}
    >
      <div
        className={cn(
          "rounded-2xl p-1 drop-shadow-xl",
          ghost.phase === "over-hopper" && "ring-2 ring-primary",
        )}
      >
        {render(ghost.id, ghost.phase === "pouring")}
      </div>
    </div>
  );
}
