import { EventPrograms } from "@/components/event-programs";
import { EventParticipants } from "@/components/festival/event-participants";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { EventImage } from "@/components/event-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { stripHtml } from "@/lib/text-utils";
import { ExpandableText } from "@/components/shared/expandable-text";
import { dateClockLabel, formatTimeText } from "@/lib/date-time-picker";

export type CalendarPreviewEvent = {
  id: string;
  title: string;
  starts_at: string | null;
  location: string | null;
  venue_name: string | null;
  description: string | null;
  image_url: string | null;
  dateLabel?: string;
  website?: string;
};

export type CalendarPreviewState = { list: CalendarPreviewEvent[]; index: number };

export function CalendarEventPreview({ state, onChange }: {
  state: CalendarPreviewState | null;
  onChange: (state: CalendarPreviewState | null) => void;
}) {
  const event = state?.list[state.index];
  const count = state?.list.length ?? 0;
  const date = event?.starts_at ? new Date(event.starts_at) : null;
  const where = event?.venue_name || event?.location;
  const step = (delta: number) => {
    if (!state || !count) return;
    onChange({ ...state, index: (state.index + delta + count) % count });
  };

  return (
    <Dialog open={!!event} onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent hideClose className="max-w-lg max-h-[90dvh] overflow-y-auto p-0">
        {event && <div>
          {count > 1 && <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <Button variant="outline" size="icon" aria-label="Previous event" onClick={() => step(-1)}><ChevronLeft /></Button>
            <span className="text-xs font-semibold text-muted-foreground">Event {(state?.index ?? 0) + 1} of {count}</span>
            <Button variant="outline" size="icon" aria-label="Next event" onClick={() => step(1)}><ChevronRight /></Button>
          </div>}
          {event.image_url && <div className="aspect-[16/9] w-full overflow-hidden bg-muted">
            <EventImage src={event.image_url} alt={event.title} className="h-full w-full object-cover" />
          </div>}
          <div className="space-y-3 p-5">
            <DialogTitle className="text-xl font-bold text-foreground">{event.title}</DialogTitle>
            {(event.dateLabel || (date && !Number.isNaN(date.getTime()))) && <div className="flex items-center gap-2 text-sm font-medium text-orange">
              <CalendarDays className="h-4 w-4 shrink-0" />
              {event.dateLabel ? formatTimeText(event.dateLabel) : (date && `${date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} · ${dateClockLabel(date)}`)}
            </div>}
            {where && <div className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" />{where}</div>}
            {event.description && <ExpandableText key={event.id} text={stripHtml(event.description)} previewLines={5} className="text-sm leading-relaxed text-muted-foreground" />}
            <EventPrograms key={event.id} eventId={event.id} website={event.website} />
            <EventParticipants key={`participants-${event.id}`} eventId={event.id} />
            <div className="flex gap-2 pt-2">
              <Button asChild variant="brand" className="flex-1 rounded-full"><Link to="/events/$eventId" params={{ eventId: event.id }} onClick={() => onChange(null)}>View full event</Link></Button>
              <Button variant="outline" className="rounded-full" onClick={() => onChange(null)}>Close</Button>
            </div>
          </div>
        </div>}
      </DialogContent>
    </Dialog>
  );
}