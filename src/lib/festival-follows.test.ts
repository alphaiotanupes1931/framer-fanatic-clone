import { describe, expect, it } from "vitest";
import { festivalNotificationRoute } from "./festival-follows";

describe("festival follower notification navigation", () => {
  it("opens a newly published festival on the festival page", () => {
    expect(festivalNotificationRoute("festival-123", true)).toEqual({
      to: "/festivals/$eventId",
      params: { eventId: "festival-123" },
    });
  });

  it("opens another organizer event on the event page", () => {
    expect(festivalNotificationRoute("event-456", false)).toEqual({
      to: "/events/$eventId",
      params: { eventId: "event-456" },
    });
  });
});
