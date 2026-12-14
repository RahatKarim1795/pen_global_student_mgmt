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

// "2026-07-15T17:00" entered in the institution's timezone, as a UTC instant.
// Datetime-local has no offset, so the timezone has to be applied here.
export function zonedDateTimeToDate(value: string, timeZone: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match || !isValidTimezone(timeZone)) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    return null;
  }

  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
  const corrected = utcGuess - timeZoneOffsetMs(new Date(utcGuess), timeZone);
  return new Date(utcGuess - timeZoneOffsetMs(new Date(corrected), timeZone));
}

function timeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const asUtc = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour") % 24, part("minute"), part("second"));
  return asUtc - date.getTime();
}
