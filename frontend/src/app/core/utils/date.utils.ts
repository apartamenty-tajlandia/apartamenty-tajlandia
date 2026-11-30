import { DateRange } from '../models/apartment.model';

const DAY_MS = 86_400_000;

/** Formats a local date as `yyyy-mm-dd` without timezone shifts. */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function addDays(value: string, days: number): string {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.max(
    0,
    Math.round((parseIsoDate(checkOut).getTime() - parseIsoDate(checkIn).getTime()) / DAY_MS),
  );
}

export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return a.from < b.to && b.from < a.to;
}

export function isNightBooked(night: string, booked: readonly DateRange[]): boolean {
  return booked.some((range) => night >= range.from && night < range.to);
}

export function isRangeAvailable(range: DateRange, booked: readonly DateRange[]): boolean {
  return !booked.some((bookedRange) => rangesOverlap(range, bookedRange));
}
