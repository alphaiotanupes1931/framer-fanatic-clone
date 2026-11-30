import { describe, expect, it } from "vitest";
import { festivalScheduleDates } from "./festival-schedule-dates";

describe("festival schedule date ordering", () => {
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