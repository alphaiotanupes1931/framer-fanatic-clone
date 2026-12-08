import { EventPrograms } from "@/components/event-programs";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { createTicketCheckout } from "@/lib/stripe.functions";
import { emailMyTickets } from "@/lib/tickets.functions";
import { activationAction, activationTicketQueryKey, type ActivationRegistration } from "@/lib/festival-registration";
import { openExternalWindow, navigateExternal, closeExternalWindow } from "@/lib/external-nav";
import { titleCase } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { EventImage } from "@/components/event-image";
import { ExpandableText } from "@/components/shared/expandable-text";
import { FestivalArtistLinks } from "@/components/festival/artist-field";
import { Ticket, Users, Check, CalendarDays, MapPin } from "lucide-react";
import { toast } from "sonner";
import { formatTimeText } from "@/lib/date-time-picker";

export function ActivationRegistrationDialog({ item, me, onClose }: { item: ActivationRegistration; me: string | null; onClose: () => void }) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const checkout = useServerFn(createTicketCheckout);
  const email = useServerFn(emailMyTickets);
  const registration = useQuery({
    queryKey: activationTicketQueryKey(item.registration_id, me, page),
    queryFn: async () => {
      const { data: event, error } = await supabase.from("events").select("id,user_id,price_cents,is_published,status,parent_festival_id").eq("id", item.registration_id).single();
      if (error) throw error;
      if (!event.parent_festival_id) throw new Error("Activation registration is unavailable.");
      const owner = me === event.user_id;
      if (!me) return { event, owner, tickets: [], count: 0, names: new Map<string, string>() };
      let query = supabase.from("tickets").select("id,buyer_id,status,buyer_total_cents,checked_in_at", { count: "exact" }).eq("event_id", event.id).not("status", "in", "(cancelled,refunded,failed)").order("created_at").order("id");
      if (!owner) query = query.eq("buyer_id", me);
      const result = await query.range(page * 24, page * 24 + 23);
      if (result.error) throw result.error;
      const tickets = result.data ?? [];
      const names = new Map<string, string>();
      if (owner && tickets.length) {
        const { data: profiles, error: profileError } = await supabase.rpc("public_profiles_by_ids", { _ids: [...new Set(tickets.flatMap((ticket) => ticket.buyer_id ? [ticket.buyer_id] : []))] });
        if (profileError) throw profileError;
        for (const profile of profiles ?? []) names.set(profile.id, titleCase(profile.display_name || profile.username || "Attendee"));
      }
      return { event, owner, tickets, count: result.count ?? 0, names };
    },
    staleTime: 0,
  });
  const data = registration.data;
  const reserve = async () => {
    if (!me || !data) return;
    setBusy(true);
    const external = data.event.price_cents > 0 ? openExternalWindow() : null;
    try {
      if (data.event.price_cents > 0) {
        const { url } = await checkout({ data: { eventId: item.registration_id, quantity, returnOrigin: window.location.origin } });
        if (url) navigateExternal(url, external); else closeExternalWindow(external);
      } else {
        const { error } = await supabase.rpc("rsvp_festival_activation", { _activation_id: item.registration_id, _quantity: quantity });
        if (error) throw error;
        await registration.refetch();
        toast.success(`RSVP confirmed for ${item.name}`);
        void email({ data: { eventId: item.registration_id } }).catch(() => toast.error("Your RSVP is saved. Your ticket is available in My Tickets, but the email could not be sent."));
      }
    } catch (error) {
      closeExternalWindow(external);
      toast.error(error instanceof Error ? error.message : (error as { message?: string })?.message || "Could not complete registration.");
    } finally { setBusy(false); }
  };
  const cancel = async (ticketId: string) => {
    setBusy(true);
    try {
      const { error } = await supabase.rpc("cancel_my_rsvp", { _ticket_id: ticketId });
      if (error) throw error;
      await registration.refetch();
      toast.success("RSVP cancelled");
    } catch (error) { toast.error((error as { message?: string })?.message || "Could not cancel RSVP."); }
    finally { setBusy(false); }
  };
  const when = formatTimeText(item.when || [item.date, item.time].filter(Boolean).join(" · "));
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent hideClose className="max-h-[85dvh] w-[calc(100%-2rem)] gap-5 overflow-y-auto rounded-2xl p-4 sm:max-w-lg sm:p-6">
      <DialogHeader className="text-left"><DialogTitle className="break-words text-xl leading-tight sm:text-2xl">{item.name}</DialogTitle><DialogDescription className="text-left">Festival activation</DialogDescription></DialogHeader>
      {item.image && <div className="relative h-52 w-full shrink-0 overflow-hidden rounded-xl border border-border bg-muted sm:h-64"><span className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Activation photo</span><EventImage src={item.image} alt={`${item.name} cover`} className="absolute inset-0 h-full w-full object-cover" loading="eager" /></div>}
      {(when || item.venue) && <div className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm text-foreground">
        {when && <p className="flex items-start gap-3"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-orange" /><span className="min-w-0 break-words font-medium">{when}</span></p>}
        {item.venue && <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange" /><span className="min-w-0 break-words font-medium">{item.venue}</span></p>}
      </div>}
      {item.description && <div className="border-t border-border pt-4"><ExpandableText text={item.description} className="text-sm leading-relaxed text-muted-foreground" /></div>}
      <EventPrograms eventId={item.registration_id} />
      <FestivalArtistLinks value={item.artists ?? ""} className="text-foreground" />
      {registration.isPending ? <p role="status">Loading registration...</p> : registration.isError ? <div className="space-y-3"><p role="alert">Could not load registration.</p><Button variant="outline" onClick={() => void registration.refetch()}>Try again</Button></div> : data && <>
        {!me ? <Button asChild variant="brand"><Link to="/auth" search={{ redirect: `/festivals/${data.event.parent_festival_id}` }}>Sign in to RSVP</Link></Button> : <>
          {!data.owner && data.count > 0 && <div className="space-y-2"><p className="flex items-center gap-2 font-semibold"><Check className="h-4 w-4" /> {data.count} ticket{data.count === 1 ? "" : "s"} for {item.name}</p>{data.tickets.map((ticket) => <div key={ticket.id} className="flex items-center justify-between gap-3 text-sm"><span>{ticket.status === "pending" ? "Payment pending" : "Confirmed"}</span>{ticket.buyer_total_cents === 0 && !ticket.checked_in_at && <Button variant="outline" size="sm" disabled={busy} onClick={() => void cancel(ticket.id)}>Cancel RSVP</Button>}</div>)}<Button asChild variant="outline"><Link to="/profile" search={{ tab: "My Tickets" }}>My Tickets</Link></Button></div>}
          <div className="grid grid-cols-[80px_minmax(0,1fr)] items-end gap-3"><label className="min-w-0 text-sm font-semibold">Quantity<Input aria-label="Ticket quantity" type="number" min={1} max={100} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(100, Math.trunc(Number(event.target.value)) || 1)))} /></label><Button variant="brand" className="min-w-0 whitespace-normal" disabled={busy || data.event.status === "cancelled"} onClick={() => void reserve()}><Ticket />{busy ? "Processing..." : activationAction({ price: data.event.price_cents > 0 ? `$${(data.event.price_cents / 100).toFixed(2)}` : "Free" })}</Button></div>
        </>}
        {data.owner && <section className="space-y-3 border-t border-border pt-4"><h3 className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4" /> {item.name} attendees ({data.count} tickets)</h3>{data.tickets.length ? data.tickets.map((ticket) => <div key={ticket.id} className="flex justify-between gap-3 border-b border-border py-2 text-sm"><span>{(ticket.buyer_id ? data.names.get(ticket.buyer_id) : null) || "Attendee"}</span><span className="text-muted-foreground">{ticket.status === "pending" ? "Pending payment" : ticket.checked_in_at ? "Checked in" : "Confirmed"}</span></div>) : <p className="text-sm text-muted-foreground">No registrations yet.</p>}</section>}
        {data.count > 24 && <div className="flex justify-between"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="outline" disabled={(page + 1) * 24 >= data.count} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </>}
      <Button variant="outline" onClick={onClose}>Close</Button>
    </DialogContent>
  </Dialog>;
}