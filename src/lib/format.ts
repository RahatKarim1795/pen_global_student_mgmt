import type { Currency } from "@/generated/prisma/enums";

const LOCALE = "en-GB";

type DecimalLike = { toString(): string };

export function formatMoney(amount: DecimalLike | number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALE, { style: "currency", currency }).format(
    Number(amount.toString()),
  );
}

// Date-only columns (@db.Date) come back as UTC midnight, so format them in UTC
// to avoid shifting the day.
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

export function formatDateTime(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
    timeZoneName: "short",
  }).format(date);
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// Date-only value (UTC midnight) from a YYYY-MM-DD string.
export function parseISODate(value: string, addDays = 0): Date {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + addDays);
  return date;
}

export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat(LOCALE, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}
