// Pure helpers for the admin dashboard: Manila ranges, buckets, safe maths.
export const RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
  { id: "all", label: "All", days: null },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];

export function parseRange(value: unknown): RangeId {
  return RANGES.some((r) => r.id === value) ? (value as RangeId) : "30d";
}

const MANILA_OFFSET_MS = 8 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** "2026-10-28" for the Manila calendar day of an instant. */
export function manilaDayKey(date: Date): string {
  return new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Start of the range: Manila midnight, (days − 1) days before today. Null for "All". */
export function rangeStart(range: RangeId, now: Date): Date | null {
  const days = RANGES.find((r) => r.id === range)!.days;
  if (days === null) return null;
  const todayKey = manilaDayKey(now);
  const manilaMidnightUtc = new Date(`${todayKey}T00:00:00Z`).getTime() - MANILA_OFFSET_MS;
  return new Date(manilaMidnightUtc - (days - 1) * DAY_MS);
}

/** Every Manila day from start to now, with zero for days that had no orders. */
export function fillDays(
  rows: { day: string; value: number }[],
  start: Date,
  now: Date,
): { day: string; value: number }[] {
  const byDay = new Map(rows.map((r) => [r.day, r.value]));
  const out: { day: string; value: number }[] = [];
  const last = manilaDayKey(now);
  for (let t = start.getTime(); ; t += DAY_MS) {
    const key = manilaDayKey(new Date(t + 1));
    out.push({ day: key, value: byDay.get(key) ?? 0 });
    if (key >= last || out.length > 400) break;
  }
  return out;
}

/** 24 hourly buckets (Manila), zero-filled. */
export function fillHours(
  rows: { hour: number; value: number }[],
): { hour: number; value: number }[] {
  const byHour = new Map(rows.map((r) => [r.hour, r.value]));
  return Array.from({ length: 24 }, (_, hour) => ({ hour, value: byHour.get(hour) ?? 0 }));
}

export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}${hour < 12 ? "a" : "p"}`;
}

/** Division that never returns NaN or Infinity. */
export function safeDiv(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 0;
}

export function percent(part: number, whole: number): string {
  return `${Math.round(safeDiv(part, whole) * 100)}%`;
}

export function shortDay(dayKey: string): string {
  const [, m, d] = dayKey.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[Number(m) - 1]} ${Number(d)}`;
}
