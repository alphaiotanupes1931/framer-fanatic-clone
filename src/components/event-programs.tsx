import { DateTimePicker } from "@/components/shared/date-time-picker";
import { ActivationRsvp } from "@/components/activation-rsvp";
import { clockLabel } from "@/lib/date-time-picker";
import { useCurrentProfile } from "@/components/app-layout";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { eventPrograms, activationPrograms, activationWebsite, programError, programPriceCents, programWebsite, type EventProgram } from "@/lib/event-programs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ImagePickerField } from "@/components/festival/festival-editing";
import { ArtistField, FestivalParticipants } from "@/components/festival/artist-field";
import { EventImage } from "@/components/event-image";
import { CalendarDays, Clock, MapPin, ChevronRight, Plus, Pencil, Trash2, Globe, ExternalLink } from "lucide-react";

function ProgramDetails({ eventId, program, onClose }: { eventId: string; program: EventProgram; onClose: () => void }) {
  const website = programWebsite(program.website);
  const hasSchedule = !!(program.date || program.startTime || program.venue);
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto rounded-2xl p-4 sm:max-w-lg sm:p-6">
      <DialogHeader className="pr-7 text-left">
        <DialogTitle className="break-words text-xl leading-tight sm:text-2xl">{program.title}</DialogTitle>
        <DialogDescription className="text-left">{program.type || "Activation details"}</DialogDescription>
      </DialogHeader>
      {program.image && <div className="relative h-52 w-full shrink-0 overflow-hidden rounded-xl border border-border bg-muted sm:h-64"><span className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Activation photo</span><EventImage src={program.image} alt={`${program.title} cover`} className="absolute inset-0 h-full w-full object-cover" loading="eager" /></div>}
      {hasSchedule && <div className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm text-foreground">
        {program.date && <p className="flex items-start gap-3"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-orange" /><span className="min-w-0 break-words font-medium">{new Date(`${program.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</span></p>}
        {program.startTime && <p className="flex items-start gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-orange" /><span className="min-w-0 break-words font-medium">{clockLabel(program.startTime)}{program.endTime && ` to ${clockLabel(program.endTime)}`}</span></p>}
        {program.venue && <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange" /><span className="min-w-0 break-words font-medium">{program.venue}</span></p>}
      </div>}
      {program.description && <div className="space-y-2 border-t border-border pt-4"><h3 className="text-sm font-semibold text-foreground">About this activation</h3><p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{program.description}</p></div>}
      {website && <a href={website} target="_blank" rel="noopener noreferrer" className="w-fit break-all text-sm font-semibold text-orange underline underline-offset-4">Visit website</a>}
      <FestivalParticipants value={program.participants} />
      <ActivationRsvp eventId={eventId} activationId={program.id} title={program.title} priceCents={programPriceCents(program.price) ?? 0} />
      <Button variant="outline" className="w-full rounded-full sm:w-auto" onClick={onClose}>Close activation</Button>
    </DialogContent>
  </Dialog>;
}

export function ProgramList({ eventId, programs }: { eventId: string; programs: EventProgram[] }) {
  const [selected, setSelected] = useState<EventProgram | null>(null);
  if (!programs.length) return null;
  return <section aria-label="Activation" className="space-y-3 border-t border-border pt-4">
    <h2 className="font-semibold text-foreground">Activation</h2>
    <div className="space-y-2">{programs.map((program) => <button type="button" key={program.id} onClick={() => setSelected(program)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-3 text-left">
      <span className="flex min-w-0 items-center gap-3">{program.image && <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted"><EventImage src={program.image} alt="" className="h-full w-full object-cover" /></span>}<span className="min-w-0"><span className="block break-words text-sm font-semibold text-foreground">{program.title}</span><span className="mt-1 block text-xs text-muted-foreground">{[program.type, clockLabel(program.startTime), program.venue].filter(Boolean).join(" · ")}</span></span></span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>)}</div>
    {selected && <ProgramDetails eventId={eventId} program={selected} onClose={() => setSelected(null)} />}
  </section>;
}

export function EventPrograms({ eventId, website: previewWebsite }: { eventId: string; website?: string | undefined }) {
  const me = useCurrentProfile();
  const { data, isError, refetch } = useQuery({
    queryKey: ["event-programs", eventId, me?.id ?? null, "with-website"], staleTime: 0,
    queryFn: async () => {
      const { data: event, error } = await supabase.from("events").select("programs,parent_festival_id,festival_activation_section").eq("id", eventId).maybeSingle();
      if (error) throw error;
      if (!event) return { programs: [], website: null };
      if (!event.parent_festival_id) return { programs: eventPrograms(event.programs), website: null };
      const { data: details, error: detailError } = await supabase.from("festival_details").select("performers,experiences,schedule").eq("event_id", event.parent_festival_id).maybeSingle();
      if (detailError) throw detailError;
      return {
        programs: activationPrograms(details, eventId, event.festival_activation_section ?? ""),
        website: activationWebsite(details, eventId, event.festival_activation_section ?? ""),
      };
    },
  });
  const website = previewWebsite === undefined ? data?.website : programWebsite(previewWebsite.trim());
  if (isError) return <div role="alert" className="text-sm text-muted-foreground">Activations could not load. <Button variant="outline" size="sm" onClick={() => void refetch()}>Retry activations</Button></div>;
  return <>
    {website && <a href={website} target="_blank" rel="noopener noreferrer" className="flex w-fit max-w-full items-center gap-2 text-sm font-semibold text-orange underline underline-offset-4">
      <Globe className="h-4 w-4 shrink-0" /><span className="min-w-0 break-all">{new URL(website).hostname.replace(/^www\./, "")}</span><ExternalLink className="h-3.5 w-3.5 shrink-0" />
    </a>}
    <ProgramList key={eventId} eventId={eventId} programs={data?.programs ?? []} />
  </>;
}

const blank = (): EventProgram => ({ id: crypto.randomUUID(), title: "", image: "", type: "", date: "", startTime: "", endTime: "", venue: "", description: "", website: "", participants: "", capacity: "", price: "" });

export function EventProgramEditor({ value, onChange }: { value: EventProgram[]; onChange: (value: EventProgram[]) => void }) {
  const [draft, setDraft] = useState<EventProgram | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof EventProgram, text: string) => { setDraft((prev) => prev ? { ...prev, [key]: text } : prev); setError(null); };
  const save = () => {
    if (!draft) return;
    const problem = programError(draft);
    if (problem) { setError(problem); return; }
    const next = { ...draft, title: draft.title.trim(), capacity: draft.capacity.trim(), price: (draft.price ?? "").trim() };
    onChange(value.some((item) => item.id === next.id) ? value.map((item) => item.id === next.id ? next : item) : [...value, next]);
    setDraft(null);
  };
  return <section aria-label="Edit activations" className="space-y-3 rounded-xl border border-border p-4">
    <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Activation</h2><Button type="button" variant="outline" size="sm" onClick={() => { setError(null); setDraft(blank()); }}><Plus className="h-4 w-4" />Add activation</Button></div>
    <p className="text-xs text-muted-foreground">Add each activation separately. Activations are saved when you save the event.</p>
    {value.map((program) => <div key={program.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border p-3"><p className="break-words text-sm font-medium">{program.title}</p><div className="flex shrink-0 gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Edit activation ${program.title}`} onClick={() => { setError(null); setDraft({ ...program }); }}><Pencil className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove activation ${program.title}`} onClick={() => onChange(value.filter((item) => item.id !== program.id))}><Trash2 className="h-4 w-4" /></Button></div></div>)}
    <Dialog open={!!draft} onOpenChange={(open) => { if (!open) setDraft(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader><DialogTitle>{value.some((item) => item.id === draft?.id) ? "Edit activation" : "Add activation"}</DialogTitle><DialogDescription>Enter the details for this activation.</DialogDescription></DialogHeader>
        {draft && <div className="space-y-4">
          <label className="block space-y-1 text-sm font-semibold">Activation title <span className="text-destructive">*</span><Input value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="Name of this activation" /></label>
          <ImagePickerField label="Activation photo" value={draft.image} onChange={(v) => set("image", v)} aspect={4 / 3} />
          <label className="block space-y-1 text-sm font-semibold">Type / category<Input value={draft.type} onChange={(e) => set("type", e.target.value)} placeholder="Performance, workshop, talk" /></label>
          <label className="block space-y-1 text-sm font-semibold">Activation date<DateTimePicker label="Activation date" kind="date" value={draft.date} onChange={(value) => set("date", value)}  /></label>
          <div className="grid grid-cols-2 gap-3"><label className="min-w-0 space-y-1 text-sm font-semibold">Start time<DateTimePicker label="Start time" kind="time" value={draft.startTime} onChange={(value) => set("startTime", value)}  /></label><label className="min-w-0 space-y-1 text-sm font-semibold">End time<DateTimePicker label="End time" kind="time" value={draft.endTime} onChange={(value) => set("endTime", value)}  /></label></div>
          <label className="block space-y-1 text-sm font-semibold">Venue / stage<Input value={draft.venue} onChange={(e) => set("venue", e.target.value)} placeholder="Where this activation takes place" /></label>
          <label className="block space-y-1 text-sm font-semibold">Activation description<Textarea rows={4} value={draft.description} onChange={(e) => set("description", e.target.value)} placeholder="What can guests expect?" /></label>
          <label className="block space-y-1 text-sm font-semibold">Website<Input value={draft.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1 text-sm font-semibold">RSVP capacity (optional)<Input type="number" min={1} max={100000} step={1} value={draft.capacity} onChange={(e) => set("capacity", e.target.value)} placeholder="Unlimited" /><span className="block text-xs font-normal text-muted-foreground">Leave blank for unlimited spots.</span></label>
            <label className="block space-y-1 text-sm font-semibold">RSVP price (optional)<div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span><Input aria-label="RSVP price in dollars" className="pl-7" type="number" min={0} max={100000} step="0.01" inputMode="decimal" value={draft.price ?? ""} onChange={(e) => set("price", e.target.value)} placeholder="0.00" /></div><span className="block text-xs font-normal text-muted-foreground">Leave blank or enter 0 for free. Paid RSVPs use ticket checkout.</span></label>
          </div>
          <ArtistField label="Add participant" value={draft.participants} onChange={(v) => set("participants", v)} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button type="button" variant="brand" onClick={save}>Save activation</Button></div>
        </div>}
      </DialogContent>
    </Dialog>
  </section>;
}
