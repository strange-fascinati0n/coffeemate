// Station pieces: machine, pantry, shelf ring, stage rail, bubble, ghost.
"use client";

import { Check, Coffee, Lock, Snowflake, Thermometer } from "lucide-react";
import { CONCENTRATE_COLOR } from "@/components/cup-illustration";
import type { PointerEvent, ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";
import type { ConcentrateKind, Preset, Recipe } from "../catalog";
import { lockLabel, premiumLabel } from "../labels";
import {
  ALL_ITEMS,
  amountText,
  itemAmount,
  itemId,
  itemMeta,
  lockedLevel,
  stageRail,
  type MachineMode,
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
  status,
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
  status: { mode: MachineMode; text: string };
}) {
  const label = preset ? CONCENTRATE_LABEL(preset) : "Brew";
  const pouring = waterPouring || concentratePouring;
  const fill = loadedItem ? CONCENTRATE_COLOR[loadedItem.kind as ConcentrateKind] : null;
  return (
    <div
      key={pulseKey}
      role="group"
      aria-label="Coffee machine"
      className={cn(
        "relative flex gap-2 rounded-[1.75rem] border border-black/20 bg-[linear-gradient(180deg,#4a4f55,#2a2e33)] p-2 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_6px_16px_rgba(0,0,0,.25)] wide:flex-col",
        pulseKey > 0 && "animate-[cm-pop_420ms_ease-out]",
      )}
    >
      {/* Bean hopper: a glass bin, and the pantry's drop target. */}
      <div
        ref={hopperRef}
        className={cn(
          "relative flex w-[38%] shrink-0 flex-col items-center justify-end overflow-hidden rounded-t-2xl rounded-b-lg border-2 bg-white/10 p-1.5 transition-colors wide:h-24 wide:w-auto",
          hopperHot
            ? "border-primary bg-primary/25"
            : loadedItem
              ? "border-white/40"
              : "border-dashed border-white/30",
        )}
      >
        {fill ? (
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-[55%] opacity-80 motion-safe:animate-[cm-pour_300ms_ease-out]"
            style={{
              background: `radial-gradient(circle at 30% 40%, rgba(255,255,255,.18) 0 2px, transparent 3px) 0 0 / 9px 8px, ${fill}`,
            }}
          />
        ) : null}
        <span className="relative flex flex-col items-center text-center text-[10px] leading-tight">
          {loadedItem ? <PantryArt item={loadedItem} size={30} /> : null}
          <span className="font-semibold tracking-wide uppercase">Hopper</span>
          <span className="line-clamp-2 text-white/75">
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

      <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
        {/* Display */}
        <div
          aria-live="polite"
          className="flex w-full items-center gap-1.5 rounded-lg border border-black/40 bg-[#0e1712] px-2 py-1.5 font-mono text-[11px] leading-tight text-[#8ef0b0] shadow-[inset_0_2px_4px_rgba(0,0,0,.6)]"
        >
          <span
            aria-hidden
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              status.mode === "off" && "bg-white/25",
              status.mode === "load" && "bg-amber-400",
              (status.mode === "ready" || status.mode === "done") && "bg-[#8ef0b0]",
              status.mode === "pouring" && "bg-[#8ef0b0] motion-safe:animate-pulse",
            )}
          />
          <span className="min-w-0 truncate">{status.text}</span>
        </div>

        {/* Buttons */}
        <div className="grid w-full grid-cols-2 gap-2">
          <MachineButton
            label={itemMeta({ group: "water" }, preset).label}
            icon={
              preset?.iced ? (
                <Snowflake className="size-5" aria-hidden />
              ) : (
                <Thermometer className="size-5" aria-hidden />
              )
            }
            pressed={waterPouring}
            lit={!disabled}
            disabled={disabled}
            tone="water"
            hold={water}
          />
          <MachineButton
            label={label}
            icon={<Coffee className="size-5" aria-hidden />}
            pressed={concentratePouring}
            lit={concentrateReady && !disabled}
            disabled={disabled}
            ariaDisabled={!concentrateReady || disabled}
            title={concentrateReady ? undefined : "Load the hopper first."}
            tone="brew"
            hold={concentrate}
          />
        </div>

        {/* Group head, portafilter and drip tray */}
        <div aria-hidden className="relative flex w-full flex-col items-center">
          <span className="h-2.5 w-14 rounded-b-md bg-[linear-gradient(180deg,#c9cdd2,#8a9097)]" />
          <span className="relative flex h-2 w-16 items-center rounded-sm bg-[#1b1d20]">
            <span className="absolute left-full h-1.5 w-7 rounded-r-full bg-[#1b1d20]" />
          </span>
          <span className="flex h-3 w-full justify-center">
            {pouring ? (
              <span className="mt-0.5 size-1.5 rounded-full bg-[#b07a4a] motion-safe:animate-[cm-drip_500ms_ease-in_infinite]" />
            ) : null}
          </span>
          <span className="h-1.5 w-[85%] rounded-full bg-[repeating-linear-gradient(90deg,#9aa0a6_0_3px,#5b6066_3px_6px)]" />
        </div>
        <p className="text-[10px] leading-tight text-white/60">Tap for one step, hold to pour.</p>
      </div>
    </div>
  );
}

/** A round machine button: pushed in while held, lit when it can run. */
function MachineButton({
  label,
  icon,
  pressed,
  lit,
  disabled,
  ariaDisabled,
  title,
  tone,
  hold,
}: {
  label: string;
  icon: ReactNode;
  pressed: boolean;
  lit: boolean;
  disabled: boolean;
  ariaDisabled?: boolean;
  title?: string;
  tone: "water" | "brew";
  hold: HoldProps;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={ariaDisabled}
      title={title}
      aria-pressed={pressed}
      className="group flex min-h-11 flex-col items-center gap-1 select-none [-webkit-touch-callout:none] disabled:opacity-50"
      {...hold}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-full border-2 transition-transform duration-75",
          pressed
            ? "translate-y-0.5 shadow-[inset_0_3px_6px_rgba(0,0,0,.5)]"
            : "shadow-[0_3px_0_rgba(0,0,0,.45),inset_0_1px_0_rgba(255,255,255,.35)] group-active:translate-y-0.5",
          lit
            ? tone === "brew"
              ? "border-primary/70 bg-[radial-gradient(circle_at_35%_30%,#ffb46b,var(--primary))] text-primary-foreground"
              : "border-sky-200/60 bg-[radial-gradient(circle_at_35%_30%,#e8f4ff,#7fb6e6)] text-[#173a5c]"
            : "border-white/15 bg-[radial-gradient(circle_at_35%_30%,#6b7076,#3b3f44)] text-white/50",
        )}
      >
        {icon}
      </span>
      <span className="line-clamp-2 text-center text-[11px] leading-tight font-semibold">
        {label}
      </span>
    </button>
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
