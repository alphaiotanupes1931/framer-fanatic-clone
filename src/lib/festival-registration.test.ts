import { describe, expect, it } from "vitest";
import { activationAdmission, activationAction, activationCardAction, activationTicketQueryKey, hasStandaloneRegistration } from "./festival-registration";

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
  it("uses standalone activation registration when registration_id and a clear price exist", () => {
    expect(activationCardAction({ price: "Free", registration_id: "child-1" }, false)).toEqual({ mode: "activation", label: "RSVP", isFree: true });
    expect(activationCardAction({ price: "RSVP", registration_id: "child-1" }, false)).toEqual({ mode: "activation", label: "RSVP", isFree: true });
    expect(activationCardAction({ price: "$25", registration_id: "child-1" }, true)).toEqual({ mode: "activation", label: "Get tickets · $25.00", isFree: false });
    expect(hasStandaloneRegistration({ price: "$25", registration_id: "child-1" })).toBe(true);
  });
  it("never shares attendee cache between separate activations", () => {
    expect(activationTicketQueryKey("ainsley", "attendee", 0)).not.toEqual(activationTicketQueryKey("laurielle", "attendee", 0));
  });
  it("never shares attendee cache between accounts", () => {
    expect(activationTicketQueryKey("ainsley", "owner", 0)).not.toEqual(activationTicketQueryKey("ainsley", "guest", 0));
  });
});