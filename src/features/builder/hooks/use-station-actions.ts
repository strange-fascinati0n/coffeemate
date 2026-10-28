// Station actions: every add goes through canAdd() and nextAmount().
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPreset, type ConcentrateKind } from "../catalog";
import {
  addedMessage,
  canAdd,
  hopperCheck,
  ingredientForConcentrate,
  itemAmount,
  nextAmount,
  writeAmount,
  type StationItem,
} from "../station";
import type { RecipeStore } from "./use-recipe-history";

const BUBBLE_MS = 2500;

export function useStationActions(store: RecipeStore, level: number) {
  const [loadedKind, setLoadedKind] = useState<ConcentrateKind | null>(null);
  const loadedRef = useRef<ConcentrateKind | null>(null);
  const [bubble, setBubble] = useState<{ id: number; text: string } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const startAmount = useRef(0);

  const recipe = store.recipe;
  const preset = recipe ? getPreset(recipe.baseId) : undefined;
  const loaded =
    !!recipe && !!preset && (recipe.concentrateMl > 0 || loadedKind === preset.concentrate);

  useEffect(() => {
    if (!bubble) return;
    const id = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => window.clearTimeout(id);
  }, [bubble]);

  const isLoaded = useCallback(() => {
    const cur = store.current();
    const p = cur ? getPreset(cur.baseId) : undefined;
    return !!cur && !!p && (cur.concentrateMl > 0 || loadedRef.current === p.concentrate);
  }, [store]);

  const reject = useCallback((text: string) => {
    setBubble({ id: Date.now(), text });
    setShakeKey((k) => k + 1);
    try {
      navigator.vibrate?.(25);
    } catch {
      // not supported (iOS Safari)
    }
  }, []);

  /** Rule check without changing anything (entering the cup with a pitcher). */
  const check = useCallback(
    (item: StationItem) => {
      const result = canAdd(store.current(), item, { level, loaded: isLoaded() });
      if (!result.ok) reject(result.message);
      return result.ok;
    },
    [isLoaded, level, reject, store],
  );

  /** One step (or one tap) of an item; false when a rule stops it. */
  const step = useCallback(
    (item: StationItem, tap = false) => {
      const cur = store.current();
      const result = canAdd(cur, item, { level, loaded: isLoaded() });
      if (!result.ok || !cur) {
        if (!result.ok) reject(result.message);
        return false;
      }
      const value = nextAmount(cur, item, { tap });
      store.update((r) => writeAmount(r, item, value));
      return true;
    },
    [isLoaded, level, reject, store],
  );

  const begin = useCallback(
    (item: StationItem) => {
      store.beginGesture();
      const cur = store.current();
      startAmount.current = cur ? itemAmount(cur, item) : 0;
    },
    [store],
  );

  const end = useCallback(
    (item: StationItem) => {
      store.endGesture();
      const cur = store.current();
      if (!cur) return;
      const added = itemAmount(cur, item) - startAmount.current;
      if (added > 0) setAnnouncement(addedMessage(cur, item, added));
    },
    [store],
  );

  const tap = useCallback(
    (item: StationItem) => {
      begin(item);
      step(item, true);
      end(item);
    },
    [begin, end, step],
  );

  const loadHopper = useCallback(
    (kind: ConcentrateKind) => {
      const cur = store.current();
      const p = cur ? getPreset(cur.baseId) : undefined;
      if (!p) return reject("Pick a drink to start");
      const result = hopperCheck(p, kind);
      if (!result.ok) return reject(result.message);
      loadedRef.current = kind;
      setLoadedKind(kind);
      setAnnouncement(`Hopper loaded with ${ingredientForConcentrate(kind).label}.`);
    },
    [reject, store],
  );

  const resetHopper = useCallback(() => {
    loadedRef.current = null;
    setLoadedKind(null);
  }, []);

  return {
    preset,
    loaded,
    loadedKind,
    bubble: bubble?.text ?? null,
    shakeKey,
    announcement,
    reject,
    check,
    step,
    begin,
    end,
    tap,
    loadHopper,
    resetHopper,
  };
}

export type StationActions = ReturnType<typeof useStationActions>;
