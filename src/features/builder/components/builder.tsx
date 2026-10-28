// Barista Builder shell: one recipe shared by the Station, the Lab and Review.
"use client";

import {
  ArrowLeft,
  ChevronLeft,
  Coffee,
  FlaskConical,
  ShoppingBag,
  Trash2,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { CupIllustration } from "@/components/cup-illustration";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { tray } from "@/features/checkout/tray-store";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { defaultRecipe, emptyRecipe, getPreset, type CategoryId, type Recipe } from "../catalog";
import { useRecipeHistory } from "../hooks/use-recipe-history";
import { useStationActions } from "../hooks/use-station-actions";
import { drinkName, isPresetDefault } from "../labels";
import { nutrition } from "../nutrition";
import { quoteRecipe } from "../pricing";
import { baseIsPoured, formatAmount, ingredientRows } from "../recipe";
import { baseProblem, hasContent, writeAmount, type StageId } from "../station";
import { tasteProfile } from "../taste";
import { HudCards, HudPill, HudSheetBody } from "./hud";
import { Lab } from "./lab";
import { LiveRegion } from "./live-region";
import { MacroPanel } from "./macro-panel";
import { Station } from "./station";
import { StageRail, type ShelfTab } from "./station-parts";

type Props = {
  level: number;
  initialRecipe?: Recipe | null;
  initialName?: string;
  notice?: string | null;
  /** Extra Review actions (save to creations, share image). */
  renderReviewActions?: (recipe: Recipe, name: string) => ReactNode;
};

const ZERO_TASTE = { boldness: 0, sweetness: 0, creaminess: 0, spice: 0 };

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

const STAGE_SHELF: Partial<Record<StageId, ShelfTab>> = {
  milk: "dairy",
  flavour: "syrup",
  toppings: "topping",
};
const STAGE_WORD: Partial<Record<StageId, string>> = {
  milk: "Milk",
  flavour: "Syrup",
  toppings: "Toppings",
};

export function Builder({
  level,
  initialRecipe = null,
  initialName,
  notice,
  renderReviewActions,
}: Props) {
  const router = useRouter();
  const store = useRecipeHistory(initialRecipe);
  const actions = useStationActions(store, level);
  const recipe = store.recipe;
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  const reducedMotion = useReducedMotion();

  const [tab, setTab] = useState<"station" | "lab">("station");
  const [reviewing, setReviewing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<CategoryId>(preset?.category ?? "coffee");
  const [shelfTab, setShelfTab] = useState<ShelfTab>("dairy");
  const [machinePulse, setMachinePulse] = useState(0);
  const [pendingBase, setPendingBase] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (notice) toast.info(notice);
  }, [notice]);

  const quote = useMemo(() => (recipe && preset ? quoteRecipe(recipe) : null), [recipe, preset]);
  const macros = useMemo(() => (recipe && preset ? nutrition(recipe) : null), [recipe, preset]);
  const taste = useMemo(
    () => (recipe && preset ? tasteProfile(recipe) : ZERO_TASTE),
    [recipe, preset],
  );
  const price = quote?.unitCentavos ?? null;
  const poured = !!recipe && !!preset && baseIsPoured(recipe);
  const name = recipe
    ? initialName && recipe === initialRecipe
      ? initialName
      : drinkName(recipe)
    : "";

  function startDrink(id: string) {
    store.replace(emptyRecipe(id));
    actions.resetHopper();
    setMenuOpen(false);
    setCategory(getPreset(id)?.category ?? "coffee");
  }

  function chooseBase(id: string) {
    const cur = store.current();
    if (cur?.baseId === id) return setMenuOpen(false);
    if (hasContent(cur)) return setPendingBase(id);
    startDrink(id);
  }

  function onStage(id: StageId, locked: boolean) {
    setTab("station");
    setReviewing(false);
    if (id === "drink") return setMenuOpen(true);
    if (locked) {
      const cur = store.current();
      if (!cur || !preset) return actions.reject("Pick a drink to start");
      const problem = baseProblem(cur, STAGE_WORD[id] ?? "That");
      return actions.reject(problem?.ok === false ? problem.message : "Pick a drink to start");
    }
    if (id === "extraction") return setMachinePulse((n) => n + 1);
    setShelfTab(STAGE_SHELF[id]!);
  }

  const hudCards = <HudCards price={price} macros={macros} taste={taste} />;
  const hudPill = <HudPill price={price} macros={macros} onOpen={() => setSheetOpen(true)} />;

  return (
    <div className="pb-24 md:pb-20">
      <LiveRegion message={actions.announcement} />

      {/* Header: back, Station | Lab, price */}
      <div className="mb-2 flex items-center gap-2">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 rounded-full md:hidden"
        >
          <Link href="/" aria-label="Back to home">
            <ChevronLeft aria-hidden />
          </Link>
        </Button>
        <h1 className="sr-only">Build a drink</h1>
        <div
          role="tablist"
          aria-label="Builder mode"
          className="grid flex-1 grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:max-w-xs"
        >
          {(
            [
              ["station", "Station", Coffee],
              ["lab", "Lab", FlaskConical],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id && !reviewing}
              onClick={() => {
                setTab(id);
                setReviewing(false);
              }}
              className={cn(
                "flex min-h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-medium",
                tab === id && !reviewing ? "bg-card-solid shadow-sm" : "text-muted-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <p className="ml-auto shrink-0 text-right">
          <span className="block font-semibold tabular-nums">{formatMoney(price ?? 0)}</span>
          <span className="block text-[10px] text-muted-foreground">incl. VAT</span>
        </p>
      </div>

      <div className="mb-2">
        <StageRail recipe={recipe} onStage={onStage} />
      </div>

      {reviewing && recipe && quote && macros ? (
        <section className="glass grid gap-4 rounded-3xl border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="flex flex-col items-center">
            <CupIllustration
              recipe={recipe}
              size={200}
              title={name}
              idPrefix="review"
              className="h-auto w-36 lg:w-48"
            />
            <p className="mt-1 text-center font-medium break-words">{name}</p>
          </div>
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Review</h2>
            <ul className="divide-y rounded-2xl bg-muted/50 text-sm">
              {ingredientRows(recipe).map((row) => (
                <li
                  key={`${row.group}-${row.key}`}
                  className="flex justify-between gap-3 px-3 py-2"
                >
                  <span>{row.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatAmount(row.amount, row.unit)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="lg:hidden">
              <MacroPanel macros={macros} />
            </div>
            <div className="flex flex-col gap-2">
              <Button
                size="lg"
                className="h-12 text-base"
                onClick={() => {
                  tray.add(name, recipe);
                  toast.success(`${name} added to your tray.`, {
                    action: { label: "View tray", onClick: () => router.push("/tray") },
                  });
                }}
              >
                <ShoppingBag aria-hidden />
                Add to tray · {formatMoney(quote.unitCentavos)}
              </Button>
              {renderReviewActions?.(recipe, name)}
              <Button variant="ghost" className="h-11" onClick={() => setReviewing(false)}>
                <ArrowLeft aria-hidden />
                Back to the table
              </Button>
            </div>
          </div>
        </section>
      ) : tab === "station" ? (
        <Station
          recipe={recipe}
          name={name}
          level={level}
          actions={actions}
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          category={category}
          setCategory={setCategory}
          onChooseBase={chooseBase}
          showClassic={!!recipe && !!preset && !isPresetDefault(recipe)}
          onClassic={() => recipe && store.replace(defaultRecipe(recipe.baseId))}
          shelfTab={shelfTab}
          setShelfTab={setShelfTab}
          machinePulse={machinePulse}
          reducedMotion={reducedMotion}
          hudCards={hudCards}
          hudPill={hudPill}
        />
      ) : (
        <Lab
          recipe={recipe}
          level={level}
          setAmount={(item, value) => store.update((r) => writeAmount(r, item, value))}
          onGestureStart={store.beginGesture}
          onGestureEnd={store.endGesture}
          onGoToStation={() => setTab("station")}
          hud={<div className="flex justify-end">{hudPill}</div>}
        />
      )}

      {/* Undo · Empty cup · Serve */}
      {!reviewing ? (
        <div className="glass sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-2 flex gap-2 border-t px-4 py-2 md:bottom-2 md:mx-0 md:rounded-2xl md:border">
          <Button
            variant="outline"
            className="h-11 flex-1"
            disabled={!store.canUndo}
            onClick={store.undo}
          >
            <Undo2 aria-hidden />
            Undo
          </Button>
          <Button
            variant="outline"
            className="h-11 flex-1"
            disabled={!recipe || !hasContent(recipe)}
            onClick={() => recipe && store.replace(emptyRecipe(recipe.baseId))}
          >
            <Trash2 aria-hidden />
            Empty cup
          </Button>
          <Button className="h-11 flex-[1.3]" disabled={!poured} onClick={() => setReviewing(true)}>
            Serve
          </Button>
        </div>
      ) : null}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>{name || "Your drink"}</SheetTitle>
            <SheetDescription>Live price, nutrition and taste.</SheetDescription>
          </SheetHeader>
          <div className="px-4">
            <HudSheetBody price={price} macros={macros} taste={taste} />
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={pendingBase !== null} onOpenChange={(o) => !o && setPendingBase(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change the base?</AlertDialogTitle>
            <AlertDialogDescription>
              Changing the base resets your recipe. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my recipe</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingBase) startDrink(pendingBase);
                setPendingBase(null);
              }}
            >
              Change base
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
