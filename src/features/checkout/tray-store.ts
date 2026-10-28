// Browser tray: React-friendly store mirrored to localStorage (best effort).
"use client";

import { useSyncExternalStore } from "react";
import type { Recipe } from "@/features/builder/catalog";

export type TrayLine = { id: string; name: string; recipe: Recipe; quantity: number };

export const MAX_LINE_QTY = 10;
const KEY = "cm.tray.v1";
const EMPTY: TrayLine[] = [];

let lines: TrayLine[] | null = null;
const listeners = new Set<() => void>();

function load(): TrayLine[] {
  if (lines) return lines;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    lines = Array.isArray(parsed) ? (parsed as TrayLine[]) : [];
  } catch {
    lines = [];
  }
  return lines;
}

function save(next: TrayLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or storage blocked: the tray still works for this tab.
  }
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      lines = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTray(): TrayLine[] {
  return useSyncExternalStore(subscribe, load, () => EMPTY);
}

export function useTrayCount(): number {
  return useTray().reduce((a, l) => a + l.quantity, 0);
}

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const tray = {
  add(name: string, recipe: Recipe, quantity = 1) {
    save([
      ...load(),
      { id: newId(), name, recipe, quantity: Math.min(MAX_LINE_QTY, Math.max(1, quantity)) },
    ]);
  },
  setQuantity(id: string, quantity: number) {
    save(
      load().map((l) =>
        l.id === id ? { ...l, quantity: Math.min(MAX_LINE_QTY, Math.max(1, quantity)) } : l,
      ),
    );
  },
  remove(id: string) {
    save(load().filter((l) => l.id !== id));
  },
  clear() {
    save([]);
  },
};
