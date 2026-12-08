import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BellPlus, BellRing } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { invalidateConnections } from "@/lib/connections";

export function FestivalFollowButton({ eventId, creatorId, me, size = "sm", className }: {
  size?: "sm" | "lg";
  className?: string;
  eventId: string;
  creatorId: string;
  me: string | null;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const isCreator = me === creatorId;
  const { data, isLoading } = useQuery({
    queryKey: ["festival-follow", eventId, me],
    enabled: !!me && !isCreator,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("festival_follows")
        .select("event_id")
        .eq("event_id", eventId)
        .eq("user_id", me!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const following = !!data;

  if (isCreator) return null;

  const toggle = async () => {
    if (!me) {
      await navigate({ to: "/auth", search: { redirect: `/festivals/${eventId}` } });
      return;
    }
    if (busy) return;
    setBusy(true);
    const result = following
      ? await supabase.from("festival_follows").delete().eq("event_id", eventId).eq("user_id", me)
      : await supabase.from("festival_follows").insert({ event_id: eventId, user_id: me });
    setBusy(false);
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["festival-follow", eventId, me] });
    invalidateConnections();
    toast.success(following ? "Unfollowed this festival" : "Following this festival and its organizer");
  };

  return (
    <Button
      type="button"
      variant={following ? "default" : "brand"}
      size={size}
      className={className}
      disabled={busy || (!!me && isLoading)}
      onClick={() => void toggle()}
      aria-pressed={following}
    >
      {following ? <BellRing /> : <BellPlus />}
      {following ? "Following event" : "Follow the event"}
    </Button>
  );
}
