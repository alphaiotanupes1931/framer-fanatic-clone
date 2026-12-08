import { describe, expect, it } from "vitest";
import { festivalScheduleDates, festivalScheduleStartsAtOrAfter, parseFestivalScheduleDate } from "./festival-schedule-dates";

describe("festival schedule date ordering", () => {
  it("keeps Sunday October 11 on its saved calendar day instead of shifting to Saturday in US time zones", () => {
    const date = parseFestivalScheduleDate("2026-10-11");
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(9);
    expect(date?.getDate()).toBe(11);
    expect(date?.getDay()).toBe(0);
  });
  it("treats typed dates and date-field values as the same calendar date", () => {
    expect(festivalScheduleDates([{ date: "Sat October 11, 2026" }, { date: "2026-10-11" }])).toEqual(["2026-10-11"]);
  });
  it("does not invent a date when none is saved", () => {
    expect(parseFestivalScheduleDate("")).toBeNull();
    expect(parseFestivalScheduleDate("Not a date")).toBeNull();
  });
  it("puts Saturday October 10 before Sunday October 11 regardless of entry order", () => {
    expect(festivalScheduleDates([{ date: "2026-10-11" }, { date: "2026-10-10" }])).toEqual(["2026-10-10", "2026-10-11"]);
  });
  it("orders dates across months and years", () => {
    expect(festivalScheduleDates([{ date: "2027-01-01" }, { date: "2026-12-31" }, { date: "2026-11-30" }])).toEqual(["2026-11-30", "2026-12-31", "2027-01-01"]);
  });
  it("keeps one button per date and excludes blank dates", () => {
    expect(festivalScheduleDates([{ date: "2026-10-11" }, { date: "" }, { date: "2026-10-10" }, { date: "2026-10-10" }])).toEqual(["2026-10-10", "2026-10-11"]);
  });
  it("keeps unrecognized date labels after real dates", () => {
    expect(festivalScheduleDates([{ date: "To be announced" }, { date: "2026-10-10" }])).toEqual(["2026-10-10", "To be announced"]);
  });
});

describe("festival schedule time filtering", () => {
  it("matches stored 24-hour values against the selected start time", () => {
    expect(festivalScheduleStartsAtOrAfter("13:30", "13:00")).toBe(true);
    expect(festivalScheduleStartsAtOrAfter("12:30", "13:00")).toBe(false);
  });
  it("reads AM/PM starts from legacy time ranges", () => {
    expect(festivalScheduleStartsAtOrAfter("1:30 PM to 3:00 PM", "13:00")).toBe(true);
    expect(festivalScheduleStartsAtOrAfter("9:00 AM to 11:00 AM", "13:00")).toBe(false);
  });
  it("excludes unknown times only while a time filter is active", () => {
    expect(festivalScheduleStartsAtOrAfter("To be announced", "13:00")).toBe(false);
    expect(festivalScheduleStartsAtOrAfter("To be announced", "")).toBe(true);
  });
});