// The Barista Table: menu board, machine, cup in a shelf ring, pantry.
"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CUP_CAPACITY_ML, liquidMl, type CategoryId, type Recipe } from "../catalog";
import { useDragPour, type DragSpec } from "../hooks/use-drag-pour";
import { useHoldPour } from "../hooks/use-hold-pour";
import type { StationActions } from "../hooks/use-station-actions";
import {
  ALL_ITEMS,
  ingredientForConcentrate,
  itemId,
  machineStatus,
  pourInterval,
  PANTRY,
  sortedPantry,
  type StationItem,
} from "../station";
import { MenuBoard } from "./menu-board";
import { PantryArt, ItemArt, itemColor } from "./station-art";
import { StationCup } from "./station-cup";
import {
  DragGhost,
  Machine,
  Pantry,
  ShelfRing,
  SpeechBubble,
  type ShelfTab,
} from "./station-parts";

const WATER: StationItem = { group: "water" };
const CONCENTRATE: StationItem = { group: "concentrate" };
const ITEM_BY_ID = new Map(ALL_ITEMS.map((i) => [itemId(i), i]));

type Props = {
  recipe: Recipe | null;
  name: string;
  level: number;
  actions: StationActions;
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  category: CategoryId;
  setCategory: (c: CategoryId) => void;
  onChooseBase: (id: string) => void;
  showClassic: boolean;
  onClassic: () => void;
  shelfTab: ShelfTab;
  setShelfTab: (t: ShelfTab) => void;
  machinePulse: number;
  reducedMotion: boolean;
  /** HUD cards (wide layouts) and the HUD pill (phone). */
  hudCards: ReactNode;
  hudPill: ReactNode;
};

export function Station(props: Props) {
  const { recipe, actions, level, reducedMotion } = props;
  const preset = actions.preset;
  const chosen = !!preset;
  const cupRef = useRef<HTMLDivElement>(null);
  const hopperRef = useRef<HTMLDivElement>(null);

  const water = useHoldPour({
    onStep: () => actions.step(WATER),
    onTap: () => actions.tap(WATER),
    onStart: () => actions.begin(WATER),
    onEnd: () => actions.end(WATER),
    intervalMs: pourInterval(WATER),
    disabled: !chosen,
  });
  const concentrate = useHoldPour({
    onStep: () => actions.step(CONCENTRATE),
    onTap: () => actions.tap(CONCENTRATE),
    onStart: () => actions.begin(CONCENTRATE),
    onEnd: () => actions.end(CONCENTRATE),
    intervalMs: pourInterval(CONCENTRATE),
    // Not loaded: still pressable so a tap explains "Load the hopper first."
    disabled: !chosen,
  });

  const itemFor = (spec: DragSpec) => ITEM_BY_ID.get(spec.id)!;
  const drag = useDragPour(
    { cup: cupRef, hopper: hopperRef },
    {
      onCupEnter: (spec) => actions.check(itemFor(spec)),
      onPourStep: (spec) => actions.step(itemFor(spec)),
      onDropHopper: (spec) =>
        actions.loadHopper(spec.id.replace("pantry:", "") as keyof typeof PANTRY),
      onTap: (spec) =>
        spec.kind === "pantry"
          ? actions.loadHopper(spec.id.replace("pantry:", "") as keyof typeof PANTRY)
          : actions.tap(itemFor(spec)),
      onGestureStart: (spec) => spec.kind === "shelf" && actions.begin(itemFor(spec)),
      onGestureEnd: (spec) => spec.kind === "shelf" && actions.end(itemFor(spec)),
    },
  );

  const ghost = drag.ghost;
  const ghostItem = ghost && !ghost.id.startsWith("pantry:") ? ITEM_BY_ID.get(ghost.id) : undefined;
  const pouringColor =
    ghost?.phase === "pouring" && ghostItem
      ? itemColor(ghostItem, preset)
      : concentrate.pouring
        ? itemColor(CONCENTRATE, preset)
        : water.pouring
          ? itemColor(WATER, preset)
          : null;

  const liquid = recipe ? liquidMl(recipe) : 0;
  const full = liquid >= CUP_CAPACITY_ML;
  const pantry = sortedPantry(preset?.concentrate ?? null);
  const loadedItem = actions.loaded && preset ? ingredientForConcentrate(preset.concentrate) : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        chosen &&
          !props.menuOpen &&
          "desk:grid desk:grid-cols-[minmax(0,1fr)_17rem] desk:items-start desk:gap-3",
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        {/* Canvas */}
        <section
          aria-label="Barista table"
          className="glass relative overflow-hidden rounded-3xl border p-3"
        >
          <SpeechBubble text={actions.bubble} />
          {!chosen || props.menuOpen ? (
            <MenuBoard
              category={props.category}
              setCategory={props.setCategory}
              selected={recipe?.baseId ?? null}
              onChoose={props.onChooseBase}
            />
          ) : (
            <>
              <div className="mb-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => props.setMenuOpen(true)}
                  className="flex min-h-11 min-w-0 items-center gap-1 rounded-full bg-muted px-3 text-sm font-semibold"
                  aria-label={`${preset!.name}. Change drink`}
                >
                  <span className="line-clamp-2 text-left leading-tight">{preset!.name}</span>
                  <ChevronDown className="size-4 shrink-0" aria-hidden />
                </button>
                {props.showClassic ? (
                  <button
                    type="button"
                    onClick={props.onClassic}
                    className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium"
                  >
                    <Sparkles className="size-3.5" aria-hidden />
                    Use classic recipe
                  </button>
                ) : null}
                <div className="ml-auto desk:hidden">{props.hudPill}</div>
              </div>
              <div className="flex flex-col gap-3 wide:grid wide:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] wide:items-center">
                <Machine
                  preset={preset}
                  loadedItem={loadedItem}
                  hopperRef={hopperRef}
                  hopperHot={ghost?.phase === "over-hopper"}
                  water={water.props}
                  concentrate={concentrate.props}
                  waterPouring={water.pouring}
                  concentratePouring={concentrate.pouring}
                  concentrateReady={actions.loaded}
                  disabled={!chosen}
                  pulseKey={props.machinePulse}
                  status={machineStatus(recipe, {
                    loaded: actions.loaded,
                    pouring: concentrate.pouring ? "concentrate" : water.pouring ? "water" : null,
                  })}
                />
                <div className="flex min-w-0 flex-col items-center gap-2">
                  <ShelfRing
                    tab={props.shelfTab}
                    setTab={props.setShelfTab}
                    recipe={recipe}
                    level={level}
                    disabled={!chosen}
                    activeId={ghost && !ghost.returning ? ghost.id : null}
                    bind={(item) =>
                      drag.bind(
                        { id: itemId(item), kind: "shelf", intervalMs: pourInterval(item) },
                        !chosen,
                      )
                    }
                  >
                    <StationCup
                      ref={cupRef}
                      recipe={recipe}
                      pouringColor={pouringColor}
                      shakeKey={actions.shakeKey}
                      reducedMotion={reducedMotion}
                      title={props.name}
                      className="w-[72%]"
                    />
                  </ShelfRing>
                  <div className="w-full max-w-[14rem]">
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span
                        className={cn(
                          "font-medium",
                          full ? "text-terracotta-ink" : "text-muted-foreground",
                        )}
                      >
                        {full ? "Cup is full" : "Cup"}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {liquid} / {CUP_CAPACITY_ML} ml
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-muted"
                      role="meter"
                      aria-label="Cup capacity"
                      aria-valuemin={0}
                      aria-valuemax={CUP_CAPACITY_ML}
                      aria-valuenow={liquid}
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          full ? "bg-terracotta" : "bg-brand",
                        )}
                        style={{ width: `${Math.min(100, (liquid / CUP_CAPACITY_ML) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        <Pantry
          items={pantry}
          disabled={!chosen}
          loadedKind={actions.loaded ? (preset?.concentrate ?? null) : null}
          bind={(p) =>
            drag.bind({ id: `pantry:${p.kind}`, kind: "pantry", intervalMs: 0 }, !chosen)
          }
        />
      </div>
      {chosen && !props.menuOpen ? (
        <aside className="hidden min-w-0 desk:block">{props.hudCards}</aside>
      ) : null}

      <DragGhost
        ghost={ghost}
        render={(id, tilted) => {
          if (id.startsWith("pantry:"))
            return <PantryArt item={PANTRY[id.slice(7) as keyof typeof PANTRY]} size={52} />;
          const item = ITEM_BY_ID.get(id);
          return item ? <ItemArt item={item} size={56} tilted={tilted && !reducedMotion} /> : null;
        }}
      />
    </div>
  );
}
