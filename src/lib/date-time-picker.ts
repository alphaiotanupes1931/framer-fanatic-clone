import { format } from "date-fns";

/** Parse date-only values locally without a UTC day shift or guessed legacy dates. */
export function pickerDate(value: string): Date | undefined {
  const match = /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2})?)?$/.exec(value);
  if (!match?.[1]) return undefined;
  const date = new Date(`${match[1]}T12:00:00`);
  return !Number.isNaN(date.getTime()) && format(date, "yyyy-MM-dd") === match[1] ? date : undefined;
}

export function clockValue(value: string): string {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(value.trim());
  if (!match) return "";
  let hour = Number(match[1]);
  const minute = Number(match[2] || "0");
  if (minute > 59) return "";
  if (match[3]) {
    if (hour < 1 || hour > 12) return "";
    hour = hour % 12 + (match[3].toLowerCase() === "pm" ? 12 : 0);
  } else if (hour > 23) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function clockParts(value: string): { hour: string; minute: string; period: "AM" | "PM" } {
  const time = clockValue(value);
  if (!time) return { hour: "", minute: "00", period: "PM" };
  const hour = Number(time.slice(0, 2));
  return { hour: String(hour % 12 || 12), minute: time.slice(3, 5), period: hour >= 12 ? "PM" : "AM" };
}

export function clockFromParts(hour: string, minute: string, period: "AM" | "PM"): string {
  if (!hour) return "";
  return clockValue(`${hour}:${minute} ${period}`);
}

export function clockLabel(value: string): string {
  const time = clockValue(value);
  if (!time) return value;
  const parts = clockParts(time);
  return `${parts.hour}:${parts.minute} ${parts.period}`;
}

/** Formats every stored clock value in a display label without changing storage. */
export function formatTimeText(value: string): string {
  return value.replace(
    /(^|[^\d:])((?:[01]?\d|2[0-3]):[0-5]\d)(?![:\d])(?!\s*(?:a\.?m\.?|p\.?m\.?))/gi,
    (_match, prefix: string, time: string) => `${prefix}${clockLabel(time)}`,
  );
}

/** Explicitly uses 12-hour time even when the visitor's device defaults to 24-hour. */
export function dateClockLabel(value: Date): string {
  return value.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function localPickerValue(date: Date | undefined, time: string, kind: "date" | "time" | "datetime"): string {
  if (kind === "time") return clockValue(time);
  if (!date) return "";
  const day = format(date, "yyyy-MM-dd");
  return kind === "date" ? day : clockValue(time) ? `${day}T${clockValue(time)}` : "";
}

export type ScheduleRange = { date: string; endDate: string; time: string; endTime: string };
export function scheduleRange(value: string): ScheduleRange {
  const empty = { date: "", endDate: "", time: "", endTime: "" };
  const [days = "", times = ""] = value.split(" · ");
  if (!/^[A-Z][a-z]{2} \d{1,2}, \d{4}( to [A-Z][a-z]{2} \d{1,2}, \d{4})?$/.test(days)) return empty;
  const dates = days.split(" to ").map((date) => new Date(`${date} 12:00:00`));
  if (dates.some((date) => Number.isNaN(date.getTime()))) return empty;
  const [startTime = "", endTime = ""] = times.split(" to ");
  return { date: dates[0] ? format(dates[0], "yyyy-MM-dd") : "", endDate: dates[1] ? format(dates[1], "yyyy-MM-dd") : "", time: clockValue(startTime), endTime: clockValue(endTime) };
}

export function scheduleRangeLabel(range: ScheduleRange): string {
  const date = pickerDate(range.date);
  if (!date) return "";
  const end = pickerDate(range.endDate);
  const days = `${format(date, "MMM d, yyyy")}${end ? ` to ${format(end, "MMM d, yyyy")}` : ""}`;
  return `${days}${range.time ? ` · ${clockLabel(range.time)}${range.endTime ? ` to ${clockLabel(range.endTime)}` : ""}` : ""}`;
}

export function festivalHourRows(value: string): { day: string; start: string; end: string }[] {
  return value.split(/;\s*|,\s*/).flatMap((part) => {
    const match = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(.+?)\s*(?:to|-|–)\s*(.+)$/i.exec(part.trim());
    const start = clockValue(match?.[2] ?? "");
    const end = clockValue(match?.[3] ?? "");
    return match?.[1] && start && end ? [{ day: match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase(), start, end }] : [];
  });
}
