import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { activationParticipants } from "@/lib/festival-artists";
import { FestivalParticipants } from "@/components/festival/artist-field";

/** Existing access policies apply to the event and parent festival reads. */
export function EventParticipants({ eventId, parentFestivalId, section, userId }: {
  eventId: string;
  parentFestivalId?: string | null;
  section?: string | null;
  userId?: string | null;
}) {
  const needsEventLookup = parentFestivalId === undefined || section === undefined;
  const { data: event } = useQuery({
    queryKey: ["festival-event-participant-source", eventId],
    enabled: needsEventLookup,
    queryFn: async () => {
      const { data, error } = await supabase.from("events")
        .select("parent_festival_id,festival_activation_section").eq("id", eventId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const resolvedParent = parentFestivalId === undefined ? event?.parent_festival_id ?? null : parentFestivalId;
  const resolvedSection = section === undefined ? event?.festival_activation_section ?? null : section;
  const { data } = useQuery({
    queryKey: ["festival-event-participants", resolvedParent, userId ?? null],
    enabled: !!resolvedParent && !!resolvedSection && (!needsEventLookup || !!event),
    queryFn: async () => {
      if (!resolvedParent) return null;
      const { data, error } = await supabase.from("festival_details")
        .select("performers,experiences,schedule").eq("event_id", resolvedParent).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  return <FestivalParticipants value={activationParticipants(data, eventId, resolvedSection ?? "")} />;
}