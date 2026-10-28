// Display formats: pesos from centavos and dates in Asia/Manila.
export const TIME_ZONE = "Asia/Manila";

const pesoNumber = new Intl.NumberFormat("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 3138700 → "₱31,387.00"; negatives → "−₱12.00". */
export function formatMoney(centavos: number): string {
  if (!Number.isInteger(centavos)) throw new Error("Money must be integer centavos");
  const sign = centavos < 0 ? "−" : "";
  return `${sign}₱${pesoNumber.format(Math.abs(centavos) / 100)}`;
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

/** "Sep 17, 2026" in Asia/Manila. */
export function formatDate(date: Date | string): string {
  return dateFormat.format(new Date(date));
}

/** "3:05 PM" in Asia/Manila. */
export function formatTime(date: Date | string): string {
  return timeFormat.format(new Date(date));
}

/** "Sep 17, 2026, 3:05 PM" in Asia/Manila. */
export function formatDateTime(date: Date | string): string {
  return `${formatDate(date)}, ${formatTime(date)}`;
}

/** "1 drink" / "3 drinks". */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
