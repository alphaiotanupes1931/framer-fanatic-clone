export type ActivationRegistration = { registration_id: string; name: string; price: string; artists?: string; when?: string; date?: string; time?: string; venue: string; description: string; image: string };

export function activationAdmission(price: string): number | null {
  const label = price.trim();
  if (["free", "rsvp", "free rsvp"].includes(label.toLowerCase())) return 0;
  if (!/^\$\d+(\.\d{1,2})?$/.test(label)) return null;
  const cents = Math.round(Number(label.slice(1)) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function activationAction(item: Pick<ActivationRegistration, "price">): string {
  const price = activationAdmission(item.price);
  return price === null ? "Registration unavailable" : price === 0 ? "RSVP" : `Get tickets · $${(price / 100).toFixed(2)}`;
}

export function hasStandaloneRegistration(item: Pick<ActivationRegistration, "price" | "registration_id">): boolean {
  return Boolean(item.registration_id) && activationAdmission(item.price) !== null;
}

/** Preview identity is independent of whether admission uses the activation or parent festival. */
export function activationPreviewEventId(item: Pick<ActivationRegistration, "registration_id">, festivalEventId: string): string {
  return item.registration_id || festivalEventId;
}

export function activationCardAction(
  item: Pick<ActivationRegistration, "price" | "registration_id">,
  festivalIsFree: boolean,
): { mode: "activation" | "festival"; label: string; isFree: boolean } {
  const cents = item.registration_id ? activationAdmission(item.price) : null;
  if (cents !== null) {
    return {
      mode: "activation",
      label: cents === 0 ? "RSVP" : `Get tickets · $${(cents / 100).toFixed(2)}`,
      isFree: cents === 0,
    };
  }
  const trimmed = item.price.trim();
  const fallback = festivalIsFree ? "RSVP" : "Tickets";
  return {
    mode: "festival",
    label: trimmed || fallback,
    isFree: trimmed ? trimmed.toLowerCase() === "free" : festivalIsFree,
  };
}

export function activationTicketQueryKey(eventId: string, userId: string | null, page: number) {
  return ["festival-activation-registration", eventId, userId, page] as const;
}

export function activationTicketName(ticket: { activation_id: string | null; ticket_type_name: string | null }): string | null {
  return ticket.activation_id ? ticket.ticket_type_name : null;
}

export type PromoterEventRecord = {
  id: string;
  title: string;
  starts_at: string;
  parent_festival_id: string | null;
};

export type PaidTicketAmount = {
  event_id: string;
  buyer_total_cents: number | null;
};

export type PromoterEventSalesRow = {
  id: string;
  title: string;
  starts_at: string;
  sold: number;
  revenue_cents: number;
};

export function aggregatePromoterEventSales(
  events: readonly PromoterEventRecord[],
  paidTickets: readonly PaidTicketAmount[],
): PromoterEventSalesRow[] {
  const parentByEventId = new Map<string, string>();
  const topLevel: PromoterEventRecord[] = [];
  for (const event of events) {
    if (event.parent_festival_id === null) {
      topLevel.push(event);
      parentByEventId.set(event.id, event.id);
    }
  }
  for (const event of events) {
    if (event.parent_festival_id !== null && parentByEventId.has(event.parent_festival_id)) {
      parentByEventId.set(event.id, event.parent_festival_id);
    }
  }
  const totals = new Map<string, { sold: number; revenue_cents: number }>();
  for (const ticket of paidTickets) {
    const targetId = parentByEventId.get(ticket.event_id);
    if (!targetId) continue;
    const current = totals.get(targetId) ?? { sold: 0, revenue_cents: 0 };
    current.sold += 1;
    current.revenue_cents += ticket.buyer_total_cents ?? 0;
    totals.set(targetId, current);
  }
  return topLevel.map((event) => {
    const summary = totals.get(event.id);
    return {
      id: event.id,
      title: event.title,
      starts_at: event.starts_at,
      sold: summary?.sold ?? 0,
      revenue_cents: summary?.revenue_cents ?? 0,
    };
  });
}