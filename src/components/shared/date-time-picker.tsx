import { useState } from "react";
import { format } from "date-fns";
import { CalendarDays, ChevronDown, Clock, Plus, Trash2 } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { pickerDate, clockValue, clockParts, clockFromParts, clockLabel, localPickerValue, scheduleRange, scheduleRangeLabel, festivalHourRows } from "@/lib/date-time-picker";

const selectClass = "h-10 min-w-0 w-full rounded-lg border border-input bg-background px-2 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
function ClockDropdowns({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const parts = clockParts(value);
  const update = (next: Partial<typeof parts>) => { const p = { ...parts, ...next }; onChange(clockFromParts(p.hour, p.minute, p.period)); };
  return <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
    <label className="min-w-0 space-y-1 text-xs text-muted-foreground">Hour<select aria-label={`${label} hour`} className={selectClass} value={parts.hour} onChange={(e) => update({ hour: e.target.value })}><option value="">Hour</option>{Array.from({ length: 12 }, (_, i) => String(i + 1)).map((hour) => <option key={hour} value={hour}>{hour}</option>)}</select></label>
    <label className="min-w-0 space-y-1 text-xs text-muted-foreground">Minute<select aria-label={`${label} minute`} className={selectClass} value={parts.minute} onChange={(e) => update({ minute: e.target.value })}>{Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map((minute) => <option key={minute} value={minute}>{minute}</option>)}</select></label>
    <label className="min-w-0 space-y-1 text-xs text-muted-foreground">AM / PM<select aria-label={`${label} AM or PM`} className={selectClass} value={parts.period} onChange={(e) => update({ period: e.target.value as "AM" | "PM" })}><option value="AM">AM</option><option value="PM">PM</option></select></label>
  </div>;
}

export function DateTimePicker({ value, onChange, label, kind = "datetime", id, className, min, disabled, allowClear = true }: {
  value: string; onChange: (value: string) => void; label: string;
  kind?: "date" | "time" | "datetime"; id?: string; className?: string;
  min?: string; disabled?: boolean; allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState("");
  const dateValue = pickerDate(value);
  const formatted = kind === "time" ? clockLabel(value) : dateValue ? `${format(dateValue, "MMM d, yyyy")}${kind === "datetime" && value.includes("T") ? ` · ${clockLabel(value.split("T")[1] ?? "")}` : ""}` : value;
  const candidate = localPickerValue(date, time, kind);
  const belowMin = !!min && !!candidate && candidate < min;
  const openPicker = (next: boolean) => { if (next) { setDate(pickerDate(value)); setTime(kind === "date" ? "" : clockValue(kind === "time" ? value : value.split("T")[1] ?? "") || "12:00"); } setOpen(next); };
  return <Popover open={open} onOpenChange={openPicker}>
    <PopoverTrigger asChild><Button id={id} type="button" variant="outline" disabled={disabled} aria-label={label} className={cn("h-auto min-h-10 w-full min-w-0 justify-between gap-2 rounded-lg border-input bg-background px-3 py-2 text-left font-normal text-foreground", !value && "text-muted-foreground", className)}>
      <span className="flex min-w-0 items-center gap-2">{kind === "time" ? <Clock className="h-4 w-4 shrink-0" /> : <CalendarDays className="h-4 w-4 shrink-0" />}<span className="min-w-0 truncate">{formatted || (kind === "date" ? "Choose date" : kind === "time" ? "Choose time" : "Choose date and time")}</span></span><ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
    </Button></PopoverTrigger>
    <PopoverContent role="dialog" aria-label={`${label} picker`} align="start" className="pointer-events-auto z-[1200] w-auto max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl p-3" style={{ maxHeight: "min(85dvh, var(--radix-popover-content-available-height))" }}>
      <p className="mb-2 text-sm font-semibold text-foreground">{label}</p>
      {kind !== "time" && <Calendar mode="single" required selected={date} onSelect={setDate} defaultMonth={date} captionLayout="dropdown" startMonth={new Date(1900, 0)} endMonth={new Date(2100, 11)} disabled={min && pickerDate(min) ? { before: pickerDate(min)! } : undefined} autoFocus className="pointer-events-auto p-0" />}
      {kind !== "date" && <div className={kind === "datetime" ? "mt-3 border-t border-border pt-3" : "w-64"}><ClockDropdowns label={label} value={time} onChange={setTime} /></div>}
      {belowMin && <p role="alert" className="mt-2 max-w-64 text-xs text-destructive">Choose a date and time after the earliest allowed start.</p>}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
        {allowClear ? <Button type="button" variant="ghost" size="sm" onClick={() => { onChange(""); setOpen(false); }}>Clear</Button> : <span />}
        <Button type="button" variant="brand" size="sm" disabled={!candidate || belowMin} onClick={() => { onChange(candidate); setOpen(false); }}>Apply</Button>
      </div>
    </PopoverContent>
  </Popover>;
}

/** Existing custom ranges remain untouched unless the person applies a replacement. */
export function FestivalDateTimePicker({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState(scheduleRange(""));
  const valid = !!range.date && (!range.endTime || !!range.time) && (!range.endDate || range.endDate >= range.date) && (!range.time || !range.endTime || range.endDate && range.endDate > range.date || range.endTime > range.time);
  return <Popover open={open} onOpenChange={(next) => { if (next) setRange(scheduleRange(value)); setOpen(next); }}>
    <PopoverTrigger asChild><Button type="button" aria-label={label} variant="outline" className="h-auto min-h-10 w-full justify-between gap-2 rounded-lg border-input bg-background text-left font-normal"><span className="flex min-w-0 items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{value || "Choose dates and times"}</span></span><ChevronDown className="h-4 w-4 shrink-0" /></Button></PopoverTrigger>
    <PopoverContent role="dialog" aria-label={`${label} picker`} align="start" className="pointer-events-auto z-[1190] w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-xl">
      <p className="text-sm font-semibold">{label}</p>
      {value && !range.date && <p className="text-xs text-muted-foreground">Your current schedule stays unchanged until you apply new dates.</p>}
      <label className="block space-y-1 text-xs font-semibold">Start date<DateTimePicker kind="date" label={`${label} start date`} value={range.date} onChange={(date) => setRange((r) => ({ ...r, date }))} /></label>
      <label className="block space-y-1 text-xs font-semibold">End date (optional)<DateTimePicker kind="date" label={`${label} end date`} value={range.endDate} min={range.date} onChange={(endDate) => setRange((r) => ({ ...r, endDate }))} /></label>
      <label className="block space-y-1 text-xs font-semibold">Start time (optional)<DateTimePicker kind="time" label={`${label} start time`} value={range.time} onChange={(time) => setRange((r) => ({ ...r, time }))} /></label>
      <label className="block space-y-1 text-xs font-semibold">End time (optional)<DateTimePicker kind="time" label={`${label} end time`} value={range.endTime} onChange={(endTime) => setRange((r) => ({ ...r, endTime }))} /></label>
      <div className="flex justify-between border-t border-border pt-3"><Button type="button" variant="ghost" size="sm" onClick={() => { onChange(""); setOpen(false); }}>Clear</Button><Button type="button" variant="brand" size="sm" disabled={!valid} onClick={() => { onChange(scheduleRangeLabel(range)); setOpen(false); }}>Apply schedule</Button></div>
    </PopoverContent>
  </Popover>;
}

export function FestivalHoursPicker({ value, onChange, label = "Hours" }: { value: string; onChange: (value: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<{ day: string; start: string; end: string }[]>([]);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const change = (index: number, patch: Partial<typeof rows[number]>) => setRows((prev) => prev.map((row, i) => i === index ? { ...row, ...patch } : row));
  return <Popover open={open} onOpenChange={(next) => { if (next) {
    const parsed = festivalHourRows(value);
    setRows(parsed.length ? parsed : [{ day: "Mon", start: "", end: "" }]);
  } setOpen(next); }}>
    <PopoverTrigger asChild><Button type="button" aria-label={label} variant="outline" className="h-auto min-h-10 w-full justify-between gap-2 rounded-lg border-input bg-background text-left font-normal"><span className="min-w-0 break-words">{value || "Choose daily hours"}</span><ChevronDown className="h-4 w-4 shrink-0" /></Button></PopoverTrigger>
    <PopoverContent role="dialog" aria-label={`${label} picker`} align="start" className="pointer-events-auto z-[1190] max-h-[80dvh] w-80 max-w-[calc(100vw-2rem)] space-y-3 overflow-y-auto rounded-xl">
      <p className="text-sm font-semibold">{label}</p>
      {value && <p className="text-xs text-muted-foreground">Saved hours stay unchanged until you apply this schedule.</p>}
      {rows.map((row, index) => <div key={index} className="space-y-2 rounded-lg border border-border p-2"><div className="flex gap-2"><select aria-label={`Hours day ${index + 1}`} value={row.day} onChange={(e) => change(index, { day: e.target.value })} className={selectClass}>{days.map((day) => <option key={day}>{day}</option>)}</select><Button type="button" variant="ghost" size="icon" aria-label={`Remove hours row ${index + 1}`} onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></Button></div><DateTimePicker kind="time" label={`Hours opening time ${index + 1}`} value={row.start} onChange={(start) => change(index, { start })} /><DateTimePicker kind="time" label={`Hours closing time ${index + 1}`} value={row.end} onChange={(end) => change(index, { end })} /></div>)}
      <Button type="button" variant="outline" size="sm" onClick={() => setRows((prev) => [...prev, { day: "Mon", start: "", end: "" }])}><Plus className="h-4 w-4" />Add day</Button>
      <div className="flex justify-between border-t border-border pt-3"><Button type="button" variant="ghost" size="sm" onClick={() => { onChange(""); setOpen(false); }}>Clear</Button><Button type="button" variant="brand" size="sm" disabled={!rows.length || rows.some((row) => !row.start || !row.end)} onClick={() => { onChange(rows.map((row) => `${row.day} ${clockLabel(row.start)} to ${clockLabel(row.end)}`).join("; ")); setOpen(false); }}>Apply hours</Button></div>
    </PopoverContent>
  </Popover>;
}
