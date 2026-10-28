// Pure rules for saved creations: names, icons and duplicates.
export const CREATION_ICONS = [
  "coffee",
  "leaf",
  "flame",
  "snowflake",
  "heart",
  "star",
  "zap",
  "moon",
  "sun",
  "cookie",
  "candy",
  "sparkles",
] as const;
export type CreationIcon = (typeof CREATION_ICONS)[number];

export const NAME_MAX = 30;

/** Trims and collapses inner whitespace. */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function nameError(name: string): string | null {
  const n = normalizeName(name);
  if (n.length === 0) return "Give your creation a name.";
  if (n.length > NAME_MAX) return `Keep it to ${NAME_MAX} characters.`;
  return null;
}

export function findDuplicate<T extends { recipeHash: string; archivedAt: Date | null }>(
  creations: T[],
  hash: string,
): T | undefined {
  return creations.find((c) => c.recipeHash === hash && c.archivedAt === null);
}

export function duplicateMessage(existingName: string): string {
  return `You already saved this recipe as '${existingName}'.`;
}

/** +25 EXP only the first time this hash is ever saved (archived ones count). */
export function earnsCreationExp<T extends { recipeHash: string }>(
  allEver: T[],
  hash: string,
): boolean {
  return !allEver.some((c) => c.recipeHash === hash);
}

/** Share image: names longer than 28 characters get an ellipsis. */
export function shareTitle(name: string, max = 28): string {
  const n = normalizeName(name);
  return n.length <= max ? n : `${n.slice(0, max - 1).trimEnd()}…`;
}
