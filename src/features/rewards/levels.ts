// Level table (cumulative EXP → title) and the perks each level unlocks.
export type LevelInfo = {
  level: number;
  title: string;
  minExp: number;
  nextExp: number | null;
  /** 0–1 progress toward the next level; 1 at max level. */
  progress: number;
  expToNext: number | null;
};

export const LEVELS = [
  { level: 1, minExp: 0, title: "Home Brewer" },
  { level: 2, minExp: 100, title: "Kitchen Brewer" },
  { level: 3, minExp: 250, title: "Café Regular" },
  { level: 4, minExp: 450, title: "Latte Learner" },
  { level: 5, minExp: 700, title: "Artisan Barista" },
  { level: 6, minExp: 1000, title: "Roast Whisperer" },
  { level: 7, minExp: 1350, title: "Flavor Alchemist" },
  { level: 8, minExp: 1750, title: "Crema Crafter" },
  { level: 9, minExp: 2200, title: "Head Barista" },
  { level: 10, minExp: 2700, title: "Coffee Mastermind" },
] as const;

export const MAX_LEVEL = LEVELS[LEVELS.length - 1]!.level;

export function levelForExp(exp: number): LevelInfo {
  const safe = Math.max(0, Math.floor(exp));
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) if (safe >= LEVELS[i]!.minExp) index = i;
  const current = LEVELS[index]!;
  const next = LEVELS[index + 1];
  if (!next) {
    return {
      level: current.level,
      title: current.title,
      minExp: current.minExp,
      nextExp: null,
      progress: 1,
      expToNext: null,
    };
  }
  const span = next.minExp - current.minExp;
  return {
    level: current.level,
    title: current.title,
    minExp: current.minExp,
    nextExp: next.minExp,
    progress: (safe - current.minExp) / span,
    expToNext: next.minExp - safe,
  };
}

/** Level-gated catalog items. */
export const UNLOCK_LEVEL = { mapleDrizzle: 3, pumpkinCream: 7 } as const;
export const GOLD_RIM_LEVEL = 10;

/** Drinks-subtotal discount rate: 3% from Level 5, 7% from Level 10 (replaces 3%). */
export function levelDiscountPercent(level: number): 0 | 3 | 7 {
  if (level >= 10) return 7;
  if (level >= 5) return 3;
  return 0;
}
