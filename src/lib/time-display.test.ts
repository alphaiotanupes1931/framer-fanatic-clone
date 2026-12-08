import { describe, expect, it } from "vitest";
import { dateClockLabel, formatTimeText } from "./date-time-picker";

describe("12-hour time display", () => {
  it("converts activation start and end times", () => {
    expect(formatTimeText("21:00 to 23:59")).toBe("9:00 PM to 11:59 PM");
  });

  it("converts legacy schedule labels without changing their dates", () => {
    expect(formatTimeText("Sunday, May 30, 2027 · 09:30 to 16:00")).toBe("Sunday, May 30, 2027 · 9:30 AM to 4:00 PM");
  });

  it("does not duplicate an existing AM or PM", () => {
    expect(formatTimeText("9:00 AM to 5:30 PM")).toBe("9:00 AM to 5:30 PM");
  });

  it("uses AM and PM for Date values regardless of device defaults", () => {
    expect(dateClockLabel(new Date(2027, 4, 30, 21, 0))).toBe("9:00 PM");
    expect(dateClockLabel(new Date(2027, 4, 30, 9, 5))).toBe("9:05 AM");
  });
});
