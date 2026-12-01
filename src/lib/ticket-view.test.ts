import { describe, expect, it } from "vitest";
import { preferredTicketView, ticketViewForStart } from "./ticket-view";

const NOW = new Date("2026-12-01T00:00:00Z").getTime();

describe("profile ticket views", () => {
  it("opens Past instead of a blank Upcoming screen when every RSVP is past", () => {
    expect(preferredTicketView(["2026-10-12T18:00:00Z"], NOW)).toBe("past");
  });

  it("opens Upcoming when an RSVP is for a future activation", () => {
    expect(preferredTicketView(["2026-10-12T18:00:00Z", "2026-12-12T05:00:00Z"], NOW)).toBe("upcoming");
  });

  it("keeps a ticket upcoming for 12 hours after the event starts", () => {
    expect(ticketViewForStart("2026-11-30T18:00:00Z", NOW)).toBe("upcoming");
    expect(ticketViewForStart("2026-11-30T11:59:59Z", NOW)).toBe("past");
  });

  it("keeps tickets with unreadable event details visible in Upcoming", () => {
    expect(ticketViewForStart(null, NOW)).toBe("upcoming");
    expect(ticketViewForStart("not-a-date", NOW)).toBe("upcoming");
  });
});
