// Pure saved-location rules: the 8-address limit and the single default.
export const MAX_LOCATIONS = 8;
export const LIMIT_MESSAGE = "You can have up to 8 saved places.";

export const LABELS = [
  { value: "home", text: "Home" },
  { value: "office", text: "Office" },
  { value: "campus", text: "Campus-Dorm" },
  { value: "other", text: "Other" },
] as const;

export function labelText(label: string): string {
  return LABELS.find((l) => l.value === label)?.text ?? "Other";
}

export function canAddLocation(activeCount: number): boolean {
  return activeCount < MAX_LOCATIONS;
}

/** The first address is always the default; later ones only when asked. */
export function shouldBeDefault(activeCount: number, requested: boolean): boolean {
  return activeCount === 0 || requested;
}

/**
 * Applies "make default" to a list: exactly one active default afterwards
 * (or none if the list is empty).
 */
export function applyDefault<T extends { id: string; isDefault: boolean }>(
  list: T[],
  defaultId: string | null,
): T[] {
  const target =
    defaultId && list.some((l) => l.id === defaultId) ? defaultId : (list[0]?.id ?? null);
  return list.map((l) => ({ ...l, isDefault: l.id === target }));
}

/** After archiving the default, the newest remaining address takes over. */
export function nextDefaultAfterArchive<
  T extends { id: string; isDefault: boolean; createdAt: Date },
>(remaining: T[]): string | null {
  if (remaining.some((l) => l.isDefault)) return null;
  const newest = [...remaining].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  return newest?.id ?? null;
}

/** "Office" rather than "Office (Office)" when the name already says the label. */
export function placeTitle(name: string, label: string): string {
  const text = labelText(label);
  return name.trim().toLowerCase() === text.toLowerCase() ? name : `${name} (${text})`;
}
