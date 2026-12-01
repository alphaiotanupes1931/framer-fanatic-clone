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

export function activationTicketQueryKey(eventId: string, userId: string | null, page: number) {
  return ["festival-activation-registration", eventId, userId, page] as const;
}