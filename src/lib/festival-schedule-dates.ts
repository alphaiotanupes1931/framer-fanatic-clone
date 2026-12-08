import { format, parseISO } from "date-fns";
import { clockValue } from "./date-time-picker";

export function parseFestivalScheduleDate(value: string): Date | null {
  if (!value.trim()) return null;
  const iso = parseISO(value.trim());
  const date = Number.isNaN(iso.getTime()) ? new Date(value) : iso;
  return Number.isNaN(date.getTime()) ? null : date;
}

export function festivalScheduleDateKey(value: string): string {
  const date = parseFestivalScheduleDate(value);
  return date ? format(date, "yyyy-MM-dd") : value.trim();
}

export function festivalScheduleDateLabel(value: string): string {
  const date = parseFestivalScheduleDate(value);
  return date ? format(date, "EEE, MMM d") : value;
}

export function festivalScheduleDates(items: readonly { date: string }[]): string[] {
  return [...new Set(items.map((item) => festivalScheduleDateKey(item.date)).filter(Boolean))].sort((a, b) => {
    const first = Date.parse(a);
    const second = Date.parse(b);
    if (Number.isNaN(first)) return Number.isNaN(second) ? a.localeCompare(b) : 1;
    if (Number.isNaN(second)) return -1;
    return first - second;
  });
}

/** Matches the first saved start time, including legacy ranges, against an AM/PM picker value. */
export function festivalScheduleStartsAtOrAfter(value: string, fromTime: string): boolean {
  const from = clockValue(fromTime);
  if (!from) return true;
  const match = /(?:^|\s)((?:[01]?\d|2[0-3])(?::[0-5]\d)?\s*(?:a\.?m\.?|p\.?m\.?)?)/i.exec(value.trim());
  const start = clockValue(match?.[1]?.trim() ?? "");
  if (!start) return false;
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  return minutes(start) >= minutes(from);
}