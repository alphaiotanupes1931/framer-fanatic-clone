export type TicketView = "upcoming" | "past";

export const TICKET_GRACE_MS = 12 * 60 * 60 * 1000;

export function ticketViewForStart(startsAt: string | null | undefined, now = Date.now()): TicketView {
  if (!startsAt) return "upcoming";
  const at = new Date(startsAt).getTime();
  if (!Number.isFinite(at)) return "upcoming";
  return at + TICKET_GRACE_MS >= now ? "upcoming" : "past";
}

export function preferredTicketView(starts: Array<string | null | undefined>, now = Date.now()): TicketView {
  return starts.some((startsAt) => ticketViewForStart(startsAt, now) === "upcoming") ? "upcoming" : "past";
}
