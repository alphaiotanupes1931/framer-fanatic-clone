import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfile } from "@/components/app-layout";
import { Button } from "@/components/ui/button";
import { titleCase } from "@/lib/utils";
import { createTicketCheckout } from "@/lib/stripe.functions";
import { useServerFn } from "@tanstack/react-start";
import { closeExternalWindow, navigateExternal, openExternalWindow } from "@/lib/external-nav";

type ActivationStatus = {
  count: number;
  capacity: number | null;
  remaining: number | null;
  rsvped: boolean;
  owner: boolean;
};

export function ActivationRsvp({ eventId, activationId, title, priceCents = 0 }: { eventId: string; activationId: string; title: string; priceCents?: number }) {
  const me = useCurrentProfile();
  const [busy, setBusy] = useState(false);
  const checkout = useServerFn(createTicketCheckout);
  const price = `$${(priceCents / 100).toFixed(2).replace(/\.00$/, "")}`;
  const status = useQuery({
    queryKey: ["activation-rsvp", eventId, activationId, me?.id ?? null],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("activation_rsvp_status", { _event_id: eventId, _activation_id: activationId });
      if (error) throw error;
      return data as unknown as ActivationStatus;
    },
  });
  const current = status.data;
  const attendees = useQuery({
    queryKey: ["activation-rsvp-attendees", eventId, activationId],
    enabled: current?.owner === true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activation_rsvps")
        .select("user_id,created_at")
        .eq("event_id", eventId)
        .eq("activation_id", activationId)
        .order("created_at");
      if (error) throw error;
      const rows = data ?? [];
      const ids = rows.map((row) => row.user_id);
      if (!ids.length) return [] as { id: string; name: string }[];
      const { data: profiles, error: profileError } = await supabase.rpc("public_profiles_by_ids", { _ids: ids });
      if (profileError) throw profileError;
      const names = new Map((profiles ?? []).map((profile) => [profile.id, titleCase(profile.display_name || profile.username || "Attendee")]));
      return rows.map((row) => ({ id: row.user_id, name: names.get(row.user_id) || "Attendee" }));
    },
  });

  const reserve = async () => {
    if (!me) return;
    setBusy(true);
    const external = priceCents > 0 ? openExternalWindow() : null;
    try {
      if (priceCents > 0) {
        const { url } = await checkout({ data: { eventId, activationId, quantity: 1, returnOrigin: window.location.origin } });
        if (!url) throw new Error("Ticket checkout could not be opened.");
        navigateExternal(url, external);
        return;
      }
      const { error } = await supabase.rpc("rsvp_event_activation", { _event_id: eventId, _activation_id: activationId });
      if (error) throw error;
      await status.refetch();
      if (current?.owner) await attendees.refetch();
      toast.success(`RSVP confirmed for ${title}. Your ticket is in My Tickets.`);
    } catch (error) {
      closeExternalWindow(external);
      toast.error((error as { message?: string })?.message || "Could not save your activation RSVP.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!me || priceCents > 0) return;
    setBusy(true);
    try {
      const { data: existingTickets, error: ticketError } = await supabase
        .from("tickets")
        .select("buyer_total_cents")
        .eq("event_id", eventId)
        .eq("activation_id", activationId)
        .eq("buyer_id", me.id)
        .not("status", "in", "(cancelled,refunded,failed)")
        .limit(1);
      if (ticketError) throw ticketError;
      if (existingTickets?.some((ticket) => ticket.buyer_total_cents > 0)) {
        toast.error("For a paid-ticket cancellation or refund, contact the event host.");
        return;
      }
      const { error } = await supabase
        .from("activation_rsvps")
        .delete()
        .eq("event_id", eventId)
        .eq("activation_id", activationId)
        .eq("user_id", me.id);
      if (error) throw error;
      await status.refetch();
      if (current?.owner) await attendees.refetch();
      toast.success("Activation RSVP cancelled");
    } catch (error) {
      toast.error((error as { message?: string })?.message || "Could not cancel your activation RSVP.");
    } finally {
      setBusy(false);
    }
  };

  if (status.isPending) return <p role="status" className="text-sm text-muted-foreground">Loading activation RSVPs…</p>;
  if (status.isError || !current) return (
    <div role="alert" className="space-y-2 rounded-xl border border-border p-3 text-sm text-muted-foreground">
      <p>Activation RSVPs could not load.</p>
      <Button type="button" variant="outline" size="sm" onClick={() => void status.refetch()}>Try again</Button>
    </div>
  );

  const full = current.remaining === 0 && !current.rsvped;
  return <section aria-label={`RSVP for ${title}`} className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Activation RSVP</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {priceCents > 0 ? `${price} per person · ` : ""}{current.capacity === null ? `${current.count} attending` : `${current.count} of ${current.capacity} spots filled`}
        </p>
      </div>
      {!me ? <Button asChild variant="brand" size="sm"><Link to="/auth" search={{ redirect: `/events/${eventId}` }}>Sign in to RSVP</Link></Button>
        : current.rsvped ? <div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1 text-sm font-semibold text-foreground"><Check className="h-4 w-4" /> You’re going</span>{priceCents > 0 ? <Button asChild variant="outline" size="sm"><Link to="/profile" search={{ tab: "My Tickets" }}>View ticket</Link></Button> : <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void cancel()}>Cancel RSVP</Button>}</div>
        : <Button type="button" variant="brand" size="sm" disabled={busy || full} onClick={() => void reserve()}>{busy ? (priceCents > 0 ? "Opening checkout…" : "Saving…") : full ? "Activation full" : priceCents > 0 ? `Get activation ticket · ${price}` : "RSVP to activation"}</Button>}
    </div>
    {full && <p className="text-xs text-muted-foreground">This activation has reached its capacity.</p>}
    {current.rsvped && priceCents > 0 && <p className="text-xs text-muted-foreground">For a paid-ticket cancellation or refund, contact the event host.</p>}
    {current.owner && <div className="border-t border-border pt-3">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Users className="h-4 w-4" /> Attendee list</h4>
      {attendees.isPending ? <p className="mt-2 text-xs text-muted-foreground">Loading attendees…</p>
        : attendees.isError ? <div className="mt-2 space-y-2"><p role="alert" className="text-xs text-muted-foreground">The attendee list could not load.</p><Button type="button" variant="outline" size="sm" onClick={() => void attendees.refetch()}>Try again</Button></div>
        : attendees.data?.length ? <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{attendees.data.map((attendee) => <li key={attendee.id}>{attendee.name}</li>)}</ul>
        : <p className="mt-2 text-xs text-muted-foreground">No activation RSVPs yet.</p>}
    </div>}
  </section>;
}
