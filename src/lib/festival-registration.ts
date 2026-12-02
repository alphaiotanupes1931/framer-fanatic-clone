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