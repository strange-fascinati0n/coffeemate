// Live builder cup: eases toward the recipe, with stream, wobble and drops.
"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import {
  CupIllustration,
  cupLayout,
  CX,
  TOP_Y,
  VIEW_H,
  VIEW_W,
} from "@/components/cup-illustration";
import { cn } from "@/lib/utils";
import type { Recipe } from "../catalog";

type Props = {
  recipe: Recipe | null;
  /** Colour of the liquid being poured right now, or null. */
  pouringColor: string | null;
  /** Bump to play the reject shake. */
  shakeKey: number;
  reducedMotion: boolean;
  title: string;
  className?: string;
};

const EASE_MS = 280;

function lerpRecipe(from: Recipe, to: Recipe, k: number): Recipe {
  const mix = (a: number, b: number) => a + (b - a) * k;
  const group = <T extends Record<string, number>>(a: T, b: T) =>
    Object.fromEntries(Object.keys(b).map((key) => [key, mix(a[key] ?? 0, b[key]!)])) as T;
  return {
    baseId: to.baseId,
    waterMl: mix(from.waterMl, to.waterMl),
    concentrateMl: mix(from.concentrateMl, to.concentrateMl),
    dairy: group(from.dairy, to.dairy),
    syrups: group(from.syrups, to.syrups),
    foams: group(from.foams, to.foams),
    toppings: group(from.toppings, to.toppings),
  };
}

function settled(a: Recipe, b: Recipe): boolean {
  return (
    JSON.stringify(lerpRecipe(a, b, 1)) === JSON.stringify(b) &&
    Math.abs(a.waterMl - b.waterMl) < 0.2
  );
}

/**
 * Display-only easing: the drawn heights glide toward `recipe` and always land on it.
 * Nothing here is an amount the user can read or that is saved.
 */
function useEasedRecipe(recipe: Recipe | null, reducedMotion: boolean): Recipe | null {
  const [shown, setShown] = useState(recipe);
  const from = useRef(recipe);
  const shownRef = useRef(recipe);

  useEffect(() => {
    if (
      !recipe ||
      !shownRef.current ||
      reducedMotion ||
      recipe.baseId !== shownRef.current.baseId
    ) {
      shownRef.current = recipe;
      from.current = recipe;
      const id = requestAnimationFrame(() => setShown(recipe));
      return () => cancelAnimationFrame(id);
    }
    from.current = shownRef.current;
    const start = performance.now();
    let raf = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / EASE_MS);
      const eased = 1 - (1 - k) ** 3;
      const next = k >= 1 ? recipe : lerpRecipe(from.current!, recipe, eased);
      shownRef.current = next;
      setShown(next);
      if (k < 1 && !settled(next, recipe)) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [recipe, reducedMotion]);

  return recipe ? (shown ?? recipe) : null;
}

const DROPS = Array.from({ length: 12 }, (_, i) => i);

export const StationCup = forwardRef<HTMLDivElement, Props>(function StationCup(
  { recipe, pouringColor, shakeKey, reducedMotion, title, className },
  ref,
) {
  const shown = useEasedRecipe(recipe, reducedMotion);
  const layout = cupLayout(shown);
  const surface = Math.max(layout.surface, TOP_Y - 10);
  const pouring = !!pouringColor && !reducedMotion;

  return (
    <div
      ref={ref}
      key={reducedMotion ? "still" : `cup-${shakeKey}`}
      className={cn(
        "relative mx-auto aspect-[5/6]",
        !reducedMotion && shakeKey > 0 && "animate-[cm-shake_380ms_ease-in-out]",
        className,
      )}
    >
      <CupIllustration
        recipe={shown}
        size={VIEW_W}
        animate={false}
        title={title}
        idPrefix="station"
        className="size-full"
      />
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden
      >
        {pouring ? (
          <>
            <rect
              x={CX - 4}
              y={-10}
              width={8}
              height={surface + 10}
              rx={4}
              fill={pouringColor!}
              opacity={0.92}
              className="animate-[cm-stream_420ms_linear_infinite]"
            />
            <ellipse
              cx={CX}
              cy={surface}
              rx={layout.hw * 0.7}
              ry={2.6}
              fill={pouringColor!}
              opacity={0.55}
              className="origin-center animate-[cm-wobble_600ms_ease-in-out_infinite]"
              style={{ transformBox: "fill-box" }}
            />
            {DROPS.map((i) => (
              <circle
                key={i}
                cx={CX + ((i * 23) % 40) - 20}
                cy={surface - 2}
                r={1.6 + (i % 3) * 0.6}
                fill={pouringColor!}
                className="animate-[cm-splash_700ms_ease-out_infinite]"
                style={{ animationDelay: `${i * 55}ms`, transformBox: "fill-box" }}
              />
            ))}
          </>
        ) : null}
      </svg>
    </div>
  );
});
