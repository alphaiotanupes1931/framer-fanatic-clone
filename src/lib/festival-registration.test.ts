import { describe, expect, it } from "vitest";
import { activationAdmission, activationAction, activationCardAction, activationPreviewEventId, activationTicketName, activationTicketQueryKey, aggregatePromoterEventSales, hasStandaloneRegistration } from "./festival-registration";

describe("independent activation registration", () => {
  it("keeps free activations free even when the festival charges admission", () => {
    expect(activationAdmission("Free")).toBe(0);
    expect(activationAction({ price: "Free" })).toBe("RSVP");
  });
  it("charges $25 for the activation, not the festival price", () => {
    expect(activationAdmission("$25")).toBe(2500);
  });
  it("does not guess a price from a blank or descriptive admission label", () => {
    expect(activationAdmission("")).toBeNull();
    expect(activationAdmission("Included with festival")).toBeNull();
  });
  it("falls back to festival admission instead of Registration unavailable for blank or descriptive labels", () => {
    expect(activationCardAction({ price: "", registration_id: "child-1" }, false)).toEqual({ mode: "festival", label: "Tickets", isFree: false });
    expect(activationCardAction({ price: "", registration_id: "child-1" }, true)).toEqual({ mode: "festival", label: "RSVP", isFree: true });
    expect(activationCardAction({ price: "Included", registration_id: "child-1" }, false)).toEqual({ mode: "festival", label: "Included", isFree: false });
    expect(activationCardAction({ price: "$10-$20", registration_id: "child-1" }, false)).toEqual({ mode: "festival", label: "$10-$20", isFree: false });
    expect(activationCardAction({ price: "Free with admission", registration_id: "child-1" }, true)).toEqual({ mode: "festival", label: "Free with admission", isFree: false });
    expect(activationCardAction({ price: "Free", registration_id: "" }, false)).toEqual({ mode: "festival", label: "Free", isFree: true });
    expect(hasStandaloneRegistration({ price: "", registration_id: "child-1" })).toBe(false);
  });
  it("uses the activation's saved ID for previews even when admission falls back to the festival", () => {
    expect(activationPreviewEventId({ registration_id: "child-1" }, "festival-1")).toBe("child-1");
    expect(activationPreviewEventId({ registration_id: "" }, "festival-1")).toBe("festival-1");
  });
  it("uses standalone activation registration when registration_id and a clear price exist", () => {
    expect(activationCardAction({ price: "Free", registration_id: "child-1" }, false)).toEqual({ mode: "activation", label: "RSVP", isFree: true });
    expect(activationCardAction({ price: "RSVP", registration_id: "child-1" }, false)).toEqual({ mode: "activation", label: "RSVP", isFree: true });
    expect(activationCardAction({ price: "$25", registration_id: "child-1" }, true)).toEqual({ mode: "activation", label: "Get tickets · $25.00", isFree: false });
    expect(hasStandaloneRegistration({ price: "$25", registration_id: "child-1" })).toBe(true);
  });
  it("shows the activation name only on activation tickets", () => {
    expect(activationTicketName({ activation_id: "workshop", ticket_type_name: "Printmaking Workshop" })).toBe("Printmaking Workshop");
    expect(activationTicketName({ activation_id: null, ticket_type_name: "Early Bird" })).toBeNull();
  });
  it("never shares attendee cache between separate activations", () => {
    expect(activationTicketQueryKey("ainsley", "attendee", 0)).not.toEqual(activationTicketQueryKey("laurielle", "attendee", 0));
  });
  it("never shares attendee cache between accounts", () => {
    expect(activationTicketQueryKey("ainsley", "owner", 0)).not.toEqual(activationTicketQueryKey("ainsley", "guest", 0));
  });
  it("rolls paid festival activation tickets into the parent festival row without inflating event count", () => {
    const rows = aggregatePromoterEventSales(
      [
        { id: "fest-1", title: "Baltimore Arts Festival", starts_at: "2026-10-10T16:00:00Z", parent_festival_id: null },
        { id: "act-1", title: "Printmaking Workshop", starts_at: "2026-10-10T18:00:00Z", parent_festival_id: "fest-1" },
        { id: "act-2", title: "Poetry Reading", starts_at: "2026-10-11T19:00:00Z", parent_festival_id: "fest-1" },
        { id: "ev-2", title: "Solo Gallery Night", starts_at: "2026-10-15T22:00:00Z", parent_festival_id: null },
      ],
      [
        { event_id: "act-1", buyer_total_cents: 2500 },
        { event_id: "act-1", buyer_total_cents: 2500 },
        { event_id: "fest-1", buyer_total_cents: 4000 },
        { event_id: "ev-2", buyer_total_cents: 1500 },
      ],
    );
    expect(rows).toEqual([
      { id: "fest-1", title: "Baltimore Arts Festival", starts_at: "2026-10-10T16:00:00Z", sold: 3, revenue_cents: 9000 },
      { id: "ev-2", title: "Solo Gallery Night", starts_at: "2026-10-15T22:00:00Z", sold: 1, revenue_cents: 1500 },
    ]);
  });
  it("counts paid activation sales even when the parent festival itself sold zero tickets", () => {
    const rows = aggregatePromoterEventSales(
      [
        { id: "fest-1", title: "Sweet Spot Festival", starts_at: "2026-10-10T16:00:00Z", parent_festival_id: null },
        { id: "act-1", title: "Eva Mystique", starts_at: "2026-10-11T21:00:00Z", parent_festival_id: "fest-1" },
      ],
      [{ event_id: "act-1", buyer_total_cents: 2500 }],
    );
    expect(rows).toEqual([
      { id: "fest-1", title: "Sweet Spot Festival", starts_at: "2026-10-10T16:00:00Z", sold: 1, revenue_cents: 2500 },
    ]);
  });
});