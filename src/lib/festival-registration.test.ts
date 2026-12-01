import { describe, expect, it } from "vitest";
import { activationAdmission, activationAction, activationTicketQueryKey } from "./festival-registration";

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
  it("never shares attendee cache between separate activations", () => {
    expect(activationTicketQueryKey("ainsley", "attendee", 0)).not.toEqual(activationTicketQueryKey("laurielle", "attendee", 0));
  });
  it("never shares attendee cache between accounts", () => {
    expect(activationTicketQueryKey("ainsley", "owner", 0)).not.toEqual(activationTicketQueryKey("ainsley", "guest", 0));
  });
});