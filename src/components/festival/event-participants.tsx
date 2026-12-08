import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { activationParticipants } from "@/lib/festival-artists";
import { FestivalParticipants } from "@/components/festival/artist-field";

/** Existing access policies apply to the parent festival read. */
export function EventParticipants({ eventId, parentFestivalId, section, userId }: {
  eventId: string;
  parentFestivalId: string | null;
  section: string | null;
  userId: string | null;
}) {
  const { data } = useQuery({
    queryKey: ["festival-event-participants", parentFestivalId, userId],
    enabled: !!parentFestivalId && !!section,
    queryFn: async () => {
      if (!parentFestivalId) return null;
      const { data, error } = await supabase.from("festival_details")
        .select("performers,experiences,schedule").eq("event_id", parentFestivalId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  return <FestivalParticipants value={activationParticipants(data, eventId, section ?? "")} />;
}