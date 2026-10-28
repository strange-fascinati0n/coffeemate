// Hold-to-pour button: tap adds one step, holding pours by elapsed time.
"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { POUR_MS, stepsForElapsed } from "../station";

export type HoldCallbacks = {
  /** Called once per pour step; return false to stop (rule failed). */
  onStep: () => boolean;
  /** Called for a click, Enter or Space (one step). */
  onTap: () => void;
  onStart?: () => void;
  onEnd?: () => void;
  intervalMs: number;
  disabled?: boolean;
};

/**
 * idle → holding (pointerdown) → pouring (after 300 ms: one step, then one per interval)
 * → idle on pointerup / cancel / leave / window blur / hidden tab. A release before
 * 300 ms is left to the browser's click, which becomes a tap.
 */
function createHoldPour(setPouring: (v: boolean) => void) {
  let callbacks: HoldCallbacks | null = null;
  const get = () => callbacks!;
  let state: { t0: number; pourStart: number | null; applied: number; raf: number } | null = null;
  let suppressClick = false;

  function stop() {
    const s = state;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    state = null;
    if (s.pourStart !== null) {
      suppressClick = true;
      setPouring(false);
      get().onEnd?.();
    }
  }

  function tick() {
    const s = state;
    if (!s) return;
    const cb = get();
    const now = performance.now();
    if (s.pourStart === null && now - s.t0 >= POUR_MS.hold) {
      s.pourStart = now;
      setPouring(true);
      cb.onStart?.();
    }
    if (s.pourStart !== null) {
      const due = 1 + stepsForElapsed(now - s.pourStart, cb.intervalMs);
      while (s.applied < due) {
        if (!cb.onStep()) return stop();
        s.applied++;
      }
    }
    s.raf = requestAnimationFrame(tick);
  }

  return {
    configure(c: HoldCallbacks) {
      callbacks = c;
    },
    stop,
    down(e: PointerEvent<HTMLButtonElement>) {
      if (get().disabled || e.button !== 0) return;
      suppressClick = false;
      state = {
        t0: performance.now(),
        pourStart: null,
        applied: 0,
        raf: requestAnimationFrame(tick),
      };
    },
    click() {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      get().onTap();
    },
  };
}

export function useHoldPour(callbacks: HoldCallbacks) {
  const [pouring, setPouring] = useState(false);
  const [engine] = useState(() => createHoldPour(setPouring));
  useEffect(() => {
    engine.configure(callbacks);
  });

  useEffect(() => {
    const onHidden = () => document.visibilityState === "hidden" && engine.stop();
    window.addEventListener("blur", engine.stop);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("blur", engine.stop);
      document.removeEventListener("visibilitychange", onHidden);
      engine.stop();
    };
  }, [engine]);

  return {
    pouring,
    props: {
      onPointerDown: engine.down,
      onPointerUp: engine.stop,
      onPointerCancel: engine.stop,
      onPointerLeave: engine.stop,
      onClick: engine.click,
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    },
  };
}
