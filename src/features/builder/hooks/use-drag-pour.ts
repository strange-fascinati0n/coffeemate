// Pointer drag engine: pick up, pour over the cup, drop on hopper.
"use client";

import { useEffect, useState, type PointerEvent, type RefObject } from "react";
import { stepsForElapsed } from "../station";

export type DragSpec = { id: string; kind: "shelf" | "pantry"; intervalMs: number };

export type DragPhase = "dragging" | "over-cup" | "pouring" | "over-hopper";
export type Ghost = {
  id: string;
  x: number;
  y: number;
  phase: DragPhase;
  returning: { x: number; y: number } | null;
};

export type DragCallbacks = {
  /** Entering the cup: run the rule; false means rejected (shake + bubble). */
  onCupEnter: (spec: DragSpec) => boolean;
  /** One pour step while over the cup; false stops pouring. */
  onPourStep: (spec: DragSpec) => boolean;
  onDropHopper: (spec: DragSpec) => void;
  onTap: (spec: DragSpec) => void;
  onGestureStart: (spec: DragSpec) => void;
  onGestureEnd: (spec: DragSpec) => void;
};

type Zones = { cup: RefObject<HTMLElement | null>; hopper: RefObject<HTMLElement | null> };

const PICKUP_MS = 180;
const PULL_PX = 10;
const ZONE_PAD = 16;

type Gesture = {
  spec: DragSpec;
  el: HTMLElement;
  pointerId: number;
  touch: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  phase: "armed" | DragPhase;
  timer: number;
  raf: number;
  pourStart: number;
  applied: number;
};

function inside(el: Element | null, x: number, y: number, pad: number): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

/**
 * idle → armed (pointerdown) → dragging (180 ms hold or >10 px mostly-vertical pull;
 * a mostly-horizontal move is left to the row's own scroll) → over-cup (inside the
 * padded cup zone, measured every frame) → pouring (rule passed; steps by elapsed
 * time). Leaving the zone returns to dragging. pointerup drops (hopper) and the ghost
 * flies home. pointercancel, Escape, window blur and a hidden tab end it cleanly.
 */
function createDragEngine(setGhost: (g: Ghost | null) => void) {
  let zones: Zones | null = null;
  let callbacks: DragCallbacks | null = null;
  const getZones = () => zones!;
  const get = () => callbacks!;
  let g: Gesture | null = null;
  let suppressClickFor: string | null = null;
  let clearTimer = 0;

  function show(s: Gesture) {
    if (s.phase !== "armed")
      setGhost({ id: s.spec.id, x: s.x, y: s.y, phase: s.phase, returning: null });
  }

  function end(drop: boolean) {
    const s = g;
    if (!s) return;
    // A quick flick can release before any frame saw the target: check once more.
    if (drop) evaluate(s);
    g = null;
    window.clearTimeout(s.timer);
    cancelAnimationFrame(s.raf);
    detach();
    try {
      if (s.el.hasPointerCapture(s.pointerId)) s.el.releasePointerCapture(s.pointerId);
    } catch {
      // already released
    }
    if (s.phase === "armed") return; // a tap: the click handler takes it
    if (drop && s.phase === "over-hopper") get().onDropHopper(s.spec);
    suppressClickFor = s.spec.id;
    get().onGestureEnd(s.spec);
    const home = s.el.getBoundingClientRect();
    setGhost({
      id: s.spec.id,
      x: s.x,
      y: s.y,
      phase: "dragging",
      returning: { x: home.left + home.width / 2, y: home.top + home.height / 2 },
    });
    window.clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => setGhost(null), 260);
  }

  /** Zone test and pour steps for the current pointer position. */
  function evaluate(s: Gesture) {
    if (s.phase !== "armed") {
      const zones = getZones();
      const cb = get();
      if (s.spec.kind === "shelf") {
        const over = inside(zones.cup.current, s.x, s.y, ZONE_PAD);
        if (over && s.phase === "dragging") {
          if (cb.onCupEnter(s.spec)) {
            s.phase = "pouring";
            s.pourStart = performance.now();
            s.applied = 0;
          } else s.phase = "over-cup";
        } else if (!over && (s.phase === "over-cup" || s.phase === "pouring")) {
          s.phase = "dragging";
        }
        if (s.phase === "pouring") {
          const due = 1 + stepsForElapsed(performance.now() - s.pourStart, s.spec.intervalMs);
          while (s.applied < due) {
            if (!cb.onPourStep(s.spec)) {
              s.phase = "over-cup";
              break;
            }
            s.applied++;
          }
        }
      } else {
        s.phase = inside(zones.hopper.current, s.x, s.y, ZONE_PAD) ? "over-hopper" : "dragging";
      }
      show(s);
    }
  }

  function frame() {
    const s = g;
    if (!s) return;
    evaluate(s);
    s.raf = requestAnimationFrame(frame);
  }

  function pickUp() {
    const s = g;
    if (!s || s.phase !== "armed") return;
    s.phase = "dragging";
    try {
      s.el.setPointerCapture(s.pointerId);
    } catch {
      // pointer already gone
    }
    get().onGestureStart(s.spec);
    show(s);
  }

  function onMove(e: globalThis.PointerEvent) {
    const s = g;
    if (!s || e.pointerId !== s.pointerId) return;
    s.x = e.clientX;
    s.y = e.clientY;
    if (s.phase === "armed") {
      const dx = Math.abs(e.clientX - s.startX);
      const dy = Math.abs(e.clientY - s.startY);
      // Only the pantry row scrolls sideways; everything else picks up in any direction.
      if ((!s.touch || s.spec.kind === "shelf") && Math.max(dx, dy) > PULL_PX) pickUp();
      else if (dy > PULL_PX && dy > dx) pickUp();
      else if (dx > PULL_PX && dx >= dy) end(false); // touch, horizontal: let the row scroll
    }
  }
  const onUp = (e: globalThis.PointerEvent) => {
    if (g?.pointerId === e.pointerId) end(true);
  };
  const onCancel = () => end(false);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") end(false);
  };
  const onHidden = () => {
    if (document.visibilityState === "hidden") end(false);
  };
  // Once picked up, stop the browser from turning the touch into a scroll.
  const onTouchMove = (e: TouchEvent) => {
    if (g && g.phase !== "armed") e.preventDefault();
  };

  function attach() {
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onCancel);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("visibilitychange", onHidden);
  }
  function detach() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("blur", onCancel);
    window.removeEventListener("touchmove", onTouchMove);
    document.removeEventListener("visibilitychange", onHidden);
  }

  return {
    configure(z: Zones, c: DragCallbacks) {
      zones = z;
      callbacks = c;
    },
    destroy: () => end(false),
    bind(spec: DragSpec, disabled = false) {
      return {
        onPointerDown: (e: PointerEvent<HTMLElement>) => {
          if (disabled || e.button !== 0 || g) return;
          suppressClickFor = null;
          g = {
            spec,
            el: e.currentTarget,
            pointerId: e.pointerId,
            touch: e.pointerType === "touch",
            startX: e.clientX,
            startY: e.clientY,
            x: e.clientX,
            y: e.clientY,
            phase: "armed",
            timer: window.setTimeout(pickUp, PICKUP_MS),
            raf: 0,
            pourStart: 0,
            applied: 0,
          };
          g.raf = requestAnimationFrame(frame);
          attach();
        },
        onClick: () => {
          if (suppressClickFor === spec.id) {
            suppressClickFor = null;
            return;
          }
          get().onTap(spec);
        },
        onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
        onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
      };
    },
  };
}

export function useDragPour(zones: Zones, callbacks: DragCallbacks) {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [engine] = useState(() => createDragEngine(setGhost));
  useEffect(() => {
    engine.configure(zones, callbacks);
  });
  useEffect(() => engine.destroy, [engine]);
  return { ghost, bind: engine.bind };
}
