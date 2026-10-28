// Picks the last few distinct drinks for the Home "Order again" row.
import type { Recipe } from "@/features/builder/catalog";
import { recipeHash } from "@/features/builder/recipe";

export type AgainSource = {
  name: string;
  recipe: Recipe;
  at: Date;
  kind: "order" | "creation";
  creationId?: string;
};

/** Newest first, one per recipe hash, at most `max`. */
export function pickOrderAgain(items: AgainSource[], max = 3): AgainSource[] {
  const seen = new Set<string>();
  const out: AgainSource[] = [];
  for (const item of [...items].sort((a, b) => b.at.getTime() - a.at.getTime())) {
    const hash = recipeHash(item.recipe);
    if (seen.has(hash)) continue;
    seen.add(hash);
    out.push(item);
    if (out.length === max) break;
  }
  return out;
}
