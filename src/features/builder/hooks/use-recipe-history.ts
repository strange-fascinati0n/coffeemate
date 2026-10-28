// The one recipe state, with gesture-grouped undo (last 20 changes).
"use client";

import { useCallback, useRef, useState } from "react";
import type { Recipe } from "../catalog";

export const UNDO_DEPTH = 20;

const same = (a: Recipe | null, b: Recipe | null) => JSON.stringify(a) === JSON.stringify(b);

export type RecipeStore = {
  recipe: Recipe | null;
  /** Latest value, readable synchronously inside pointer handlers. */
  current: () => Recipe | null;
  /** The only write path: edit a copy of the current recipe. */
  update: (fn: (r: Recipe) => void) => void;
  /** Replace the whole recipe (new drink, classic recipe, empty cup) as one undo step. */
  replace: (next: Recipe | null) => void;
  /** Group every change until endGesture() into one undo entry. */
  beginGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  canUndo: boolean;
};

export function useRecipeHistory(initial: Recipe | null): RecipeStore {
  const [recipe, setRecipe] = useState<Recipe | null>(initial);
  const ref = useRef<Recipe | null>(initial);
  const past = useRef<(Recipe | null)[]>([]);
  const gesture = useRef<{ snapshot: Recipe | null } | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  const apply = useCallback((next: Recipe | null) => {
    ref.current = next;
    setRecipe(next);
  }, []);

  const push = useCallback((snapshot: Recipe | null) => {
    past.current = [...past.current, snapshot].slice(-UNDO_DEPTH);
    setCanUndo(true);
  }, []);

  const beginGesture = useCallback(() => {
    if (!gesture.current) gesture.current = { snapshot: ref.current };
  }, []);

  const endGesture = useCallback(() => {
    const g = gesture.current;
    gesture.current = null;
    if (g && !same(g.snapshot, ref.current)) push(g.snapshot);
  }, [push]);

  const update = useCallback(
    (fn: (r: Recipe) => void) => {
      const prev = ref.current;
      if (!prev) return;
      const next = structuredClone(prev);
      fn(next);
      if (same(prev, next)) return;
      if (!gesture.current) push(prev);
      apply(next);
    },
    [apply, push],
  );

  const replace = useCallback(
    (next: Recipe | null) => {
      if (same(ref.current, next)) return;
      push(ref.current);
      apply(next);
    },
    [apply, push],
  );

  const undo = useCallback(() => {
    gesture.current = null;
    const prev = past.current.pop();
    setCanUndo(past.current.length > 0);
    if (prev !== undefined) apply(prev);
  }, [apply]);

  return {
    recipe,
    current: () => ref.current,
    update,
    replace,
    beginGesture,
    endGesture,
    undo,
    canUndo,
  };
}
