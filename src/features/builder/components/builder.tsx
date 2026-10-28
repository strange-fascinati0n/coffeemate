// Barista Builder: five strict steps, live cup, price, macros and taste.
"use client";

import { Check, ChevronLeft, Lock, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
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
import {
  CATEGORIES,
  CONCENTRATE_LIMITS,
  CONCENTRATE_META,
  CUP_CAPACITY_ML,
  DAIRY_KEYS,
  DAIRY_META,
  defaultRecipe,
  FOAM_KEYS,
  FOAM_META,
  getPreset,
  liquidMl,
  PRESETS,
  SHOT_ML,
  SYRUP_KEYS,
  SYRUP_META,
  SYRUP_TOTAL_MAX,
  syrupTotalMl,
  TOPPING_KEYS,
  TOPPING_META,
  WATER_META,
  type CategoryId,
  type Recipe,
} from "../catalog";
import { drinkName, isPresetDefault, lockLabel, premiumLabel, rateLabel } from "../labels";
import { nutrition } from "../nutrition";
import { quoteRecipe } from "../pricing";
import {
  CONCENTRATE_RATE,
  DAIRY_RATE,
  FOAM_RATE,
  SYRUP_RATE,
  TOPPING_RATE,
} from "../pricing-config";
import { canAdvance, ingredientRows, formatAmount, STEPS, stepState } from "../recipe";
import { tasteProfile } from "../taste";
import { LayerTile } from "./layer-tile";
import { MacroPanel } from "./macro-panel";
import { SliderField } from "./slider-field";
import { TasteRadar } from "./taste-radar";

const SHEET_SEEN_KEY = "cm.statsSheetSeen";
const REVIEW = 6;

type Props = {
  level: number;
  initialRecipe?: Recipe | null;
  initialName?: string;
  notice?: string | null;
  /** Extra Review-screen actions (save to creations, share image). */
  renderReviewActions?: (recipe: Recipe, name: string) => ReactNode;
};

export function Builder({
  level,
  initialRecipe = null,
  initialName,
  notice,
  renderReviewActions,
}: Props) {
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(initialRecipe);
  const [step, setStep] = useState(initialRecipe ? 2 : 1);
  const [furthest, setFurthest] = useState(initialRecipe ? 5 : 1);
  const [category, setCategory] = useState<CategoryId>(
    (initialRecipe && getPreset(initialRecipe.baseId)?.category) || "coffee",
  );
  const [pendingBase, setPendingBase] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (notice) toast.info(notice);
  }, [notice]);

  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  const quote = useMemo(() => (recipe && preset ? quoteRecipe(recipe) : null), [recipe, preset]);
  const macros = useMemo(() => (recipe && preset ? nutrition(recipe) : null), [recipe, preset]);
  const taste = useMemo(
    () =>
      recipe && preset
        ? tasteProfile(recipe)
        : { boldness: 0, sweetness: 0, creaminess: 0, spice: 0 },
    [recipe, preset],
  );
  const liquid = recipe ? liquidMl(recipe) : 0;
  const remaining = CUP_CAPACITY_ML - liquid;
  const full = remaining <= 0;
  const steps = stepState(recipe, step, furthest);
  const name = recipe
    ? initialName && recipe === initialRecipe
      ? initialName
      : drinkName(recipe)
    : "";

  function update(fn: (r: Recipe) => void) {
    setRecipe((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }

  function chooseBase(id: string) {
    if (recipe && recipe.baseId !== id && !isPresetDefault(recipe)) {
      setPendingBase(id);
      return;
    }
    setRecipe(defaultRecipe(id));
  }

  function goTo(n: number) {
    setStep(n);
    if (n === 2) maybeOpenSheet();
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function maybeOpenSheet() {
    if (typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches) return;
    try {
      if (window.localStorage.getItem(SHEET_SEEN_KEY)) return;
      window.localStorage.setItem(SHEET_SEEN_KEY, "1");
    } catch {
      return;
    }
    setSheetOpen(true);
  }

  // Starting straight at Step 2 (e.g. ?base=) counts as reaching it for the first time.
  useEffect(() => {
    if (!initialRecipe) return;
    const id = requestAnimationFrame(() => maybeOpenSheet());
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  function next() {
    const target = step + 1;
    setFurthest((f) => Math.max(f, Math.min(target, 5)));
    goTo(target);
  }

  const advanceOk = step <= 5 && canAdvance(recipe, step);
  const zeroHint: Record<number, string> = {
    3: "No dairy, that's fine.",
    4: "No syrup, that's fine.",
    5: "No toppings, that's fine.",
  };
  const stepEmpty =
    !!recipe &&
    ((step === 3 && DAIRY_KEYS.every((k) => recipe.dairy[k] === 0)) ||
      (step === 4 && SYRUP_KEYS.every((k) => recipe.syrups[k] === 0)) ||
      (step === 5 &&
        [...FOAM_KEYS].every((k) => recipe.foams[k] === 0) &&
        TOPPING_KEYS.every((k) => recipe.toppings[k] === 0)));

  const priceText = quote ? formatMoney(quote.unitCentavos) : "₱0.00";

  const statsPanel = (
    <div className="space-y-4">
      <div>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{priceText}</p>
        <p className="text-xs text-muted-foreground">incl. 12% VAT</p>
      </div>
      {macros ? (
        <MacroPanel macros={macros} />
      ) : (
        <p className="text-sm text-muted-foreground">Pick a base to see macros.</p>
      )}
      <TasteRadar taste={taste} />
    </div>
  );

  return (
    <div className="pb-24 lg:pb-0">
      {/* Step chips */}
      <div className="mb-3 flex items-center gap-2">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 rounded-full lg:hidden"
        >
          <Link href="/" aria-label="Back to home">
            <ChevronLeft aria-hidden />
          </Link>
        </Button>
        <h1 className="sr-only">Build a drink</h1>
        <ol className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto" aria-label="Steps">
          {STEPS.map((s, i) => {
            const info = steps[i]!;
            const locked = info.status === "locked";
            const isCurrent = step === s.n;
            return (
              <li key={s.n} className="shrink-0">
                <button
                  type="button"
                  aria-disabled={locked}
                  aria-current={isCurrent ? "step" : undefined}
                  title={info.lockedHint ?? s.label}
                  onClick={() => (locked ? toast(info.lockedHint) : goTo(s.n))}
                  className={cn(
                    "flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
                    isCurrent && "border-primary bg-primary text-primary-foreground",
                    !isCurrent && info.status === "done" && "border-primary/40 text-brand-ink",
                    !isCurrent && info.status === "open" && "text-foreground",
                    locked && "cursor-not-allowed border-dashed text-muted-foreground opacity-70",
                  )}
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-background/30 text-xs tabular-nums">
                    {locked ? (
                      <Lock className="size-3" aria-hidden />
                    ) : info.status === "done" && !isCurrent ? (
                      <Check className="size-3" aria-hidden />
                    ) : (
                      s.n
                    )}
                  </span>
                  <span className={cn(!isCurrent && "hidden sm:inline")}>{s.label}</span>
                  {locked ? <span className="sr-only">{info.lockedHint}</span> : null}
                </button>
              </li>
            );
          })}
          <li className="shrink-0">
            <button
              type="button"
              aria-disabled={furthest < 5 || !canAdvance(recipe, 5)}
              onClick={() =>
                furthest >= 5 && canAdvance(recipe, 5) ? goTo(REVIEW) : toast("Finish step 5 first")
              }
              className={cn(
                "flex min-h-11 items-center rounded-full border px-3 text-sm font-medium",
                step === REVIEW
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              Review
            </button>
          </li>
        </ol>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)] lg:items-start">
        {/* Cup + capacity (phone: top; desktop: middle column) */}
        <section className="glass order-1 rounded-3xl border p-4 lg:sticky lg:top-20 lg:order-2">
          <div className="flex justify-center">
            <CupIllustration
              recipe={recipe}
              size={200}
              title={name || "Empty cup"}
              className="h-auto w-32 sm:w-40 lg:w-[200px]"
            />
          </div>
          <p className="mt-1 text-center text-sm font-medium break-words">
            {name || "Pick a base to start"}
          </p>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs">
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
              className="h-2.5 overflow-hidden rounded-full bg-muted"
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
          {/* Phone one-line stats */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="mt-3 flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl bg-muted/60 px-3 text-sm lg:hidden"
            aria-label="Show nutrition and taste"
          >
            <span className="truncate text-muted-foreground">
              {macros
                ? `${macros.kcal} kcal · ${macros.sugarG.toFixed(1)} g sugar`
                : "No drink yet"}
            </span>
            <span className="font-semibold tabular-nums">{priceText}</span>
          </button>
        </section>

        {/* Step controls */}
        <section className="glass order-2 rounded-3xl border p-4 lg:order-1">
          {step === 1 ? (
            <StepBase
              category={category}
              setCategory={setCategory}
              selected={recipe?.baseId ?? null}
              onChoose={chooseBase}
            />
          ) : null}

          {step === 2 && recipe && preset ? (
            <StepShell
              title="Step 2 · Extraction"
              hint={canAdvance(recipe, 2) ? null : "Pour your base first."}
            >
              <SliderField
                label="Water"
                value={recipe.waterMl}
                step={WATER_META.step}
                max={WATER_META.max}
                limit={recipe.waterMl + remaining}
                unit="ml"
                onChange={(v) => update((r) => (r.waterMl = v))}
              />
              <SliderField
                label={CONCENTRATE_META[preset.concentrate].label}
                value={recipe.concentrateMl}
                step={CONCENTRATE_LIMITS.step}
                max={CONCENTRATE_LIMITS.max}
                limit={recipe.concentrateMl + remaining}
                unit="ml"
                readout={
                  CONCENTRATE_META[preset.concentrate].shots
                    ? `${+(recipe.concentrateMl / SHOT_ML).toFixed(2)} ${recipe.concentrateMl === SHOT_ML ? "shot" : "shots"}`
                    : undefined
                }
                hint={
                  CONCENTRATE_META[preset.concentrate].shots
                    ? `1 shot = 30 ml · ${rateLabel(CONCENTRATE_RATE[preset.concentrate], "ml")}`
                    : rateLabel(CONCENTRATE_RATE[preset.concentrate], "ml")
                }
                onChange={(v) => update((r) => (r.concentrateMl = v))}
              />
            </StepShell>
          ) : null}

          {step === 3 && recipe ? (
            <StepShell title="Step 3 · Dairy" hint={stepEmpty ? zeroHint[3] : null}>
              {DAIRY_KEYS.map((k) => (
                <SliderField
                  key={k}
                  label={DAIRY_META[k].label}
                  value={recipe.dairy[k]}
                  step={DAIRY_META[k].step}
                  max={DAIRY_META[k].max}
                  limit={recipe.dairy[k] + remaining}
                  unit="ml"
                  hint={rateLabel(DAIRY_RATE[k], "ml")}
                  onChange={(v) => update((r) => (r.dairy[k] = v))}
                />
              ))}
            </StepShell>
          ) : null}

          {step === 4 && recipe ? (
            <StepShell
              title="Step 4 · Flavour"
              hint={
                stepEmpty
                  ? zeroHint[4]
                  : syrupTotalMl(recipe) >= SYRUP_TOTAL_MAX
                    ? `Syrups can total ${SYRUP_TOTAL_MAX} ml.`
                    : null
              }
            >
              {SYRUP_KEYS.map((k) => (
                <SliderField
                  key={k}
                  label={`${SYRUP_META[k].label} syrup`}
                  value={recipe.syrups[k]}
                  step={SYRUP_META[k].step}
                  max={SYRUP_META[k].max}
                  limit={Math.min(
                    recipe.syrups[k] + remaining,
                    recipe.syrups[k] + (SYRUP_TOTAL_MAX - syrupTotalMl(recipe)),
                  )}
                  unit="ml"
                  hint={`${rateLabel(SYRUP_RATE[k], "ml")}${k === "pumpkinSpice" ? " · Seasonal" : ""}`}
                  onChange={(v) => update((r) => (r.syrups[k] = v))}
                />
              ))}
            </StepShell>
          ) : null}

          {step === 5 && recipe ? (
            <StepShell title="Step 5 · Foam & Toppings" hint={stepEmpty ? zeroHint[5] : null}>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {FOAM_KEYS.map((k) => (
                  <LayerTile
                    key={k}
                    label={FOAM_META[k].label}
                    value={recipe.foams[k]}
                    step={FOAM_META[k].step}
                    max={FOAM_META[k].max}
                    unit="g"
                    priceLabel={rateLabel(FOAM_RATE[k], "g")}
                    locked={k === "pumpkinCream" ? lockLabel("pumpkinCream", level) : null}
                    onChange={(v) => update((r) => (r.foams[k] = v))}
                  />
                ))}
                {TOPPING_KEYS.map((k) => (
                  <LayerTile
                    key={k}
                    label={TOPPING_META[k].label}
                    value={recipe.toppings[k]}
                    step={TOPPING_META[k].step}
                    max={TOPPING_META[k].max}
                    unit={TOPPING_META[k].unit === "dash" ? "dash" : "g"}
                    priceLabel={rateLabel(TOPPING_RATE[k], TOPPING_META[k].unit)}
                    premium={premiumLabel(k)}
                    locked={k === "mapleDrizzle" ? lockLabel("mapleDrizzle", level) : null}
                    onChange={(v) => update((r) => (r.toppings[k] = v))}
                  />
                ))}
              </div>
            </StepShell>
          ) : null}

          {step === REVIEW && recipe && quote && macros ? (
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
              </div>
            </div>
          ) : null}

          {/* Back / Next */}
          {step <= 5 ? (
            <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-4 flex gap-2 border-t bg-card-solid/90 px-4 pt-3 pb-3 backdrop-blur md:bottom-0 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
              <Button
                variant="outline"
                size="lg"
                className="h-12 flex-1"
                disabled={step === 1}
                onClick={() => goTo(step - 1)}
              >
                Back
              </Button>
              <Button size="lg" className="h-12 flex-1" disabled={!advanceOk} onClick={next}>
                {step === 5 ? "Review" : "Next"}
              </Button>
            </div>
          ) : (
            <Button variant="ghost" className="mt-2 h-11 w-full" onClick={() => goTo(5)}>
              Back to toppings
            </Button>
          )}
        </section>

        {/* Desktop right column */}
        <aside className="glass order-3 hidden rounded-3xl border p-4 lg:sticky lg:top-20 lg:block">
          {statsPanel}
        </aside>
      </div>

      {/* Phone stats sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden"
        >
          <SheetHeader>
            <SheetTitle>{name || "Your drink"}</SheetTitle>
            <SheetDescription>Live price, nutrition and taste.</SheetDescription>
          </SheetHeader>
          <div className="px-4">{statsPanel}</div>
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
                if (pendingBase) setRecipe(defaultRecipe(pendingBase));
                setFurthest(1);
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

function StepShell({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

function StepBase({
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
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Step 1 · Base</h2>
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
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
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
                size={56}
                animate={false}
                idPrefix={`p-${p.id}`}
                title=""
              />
              <span className="line-clamp-2 text-sm leading-tight font-medium">{p.name}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatMoney(p.priceCentavos)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
