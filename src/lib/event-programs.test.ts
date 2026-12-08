import { describe, expect, it } from "vitest";
import { activationPrograms, activationWebsite, eventPrograms, programError, programPriceCents, programWebsite } from "./event-programs";
const program = { id: "a", title: "Opening talk", image: "", type: "Talk", date: "2026-12-12", startTime: "10:00", endTime: "11:00", venue: "Hall", description: "Details", website: "", participants: "", capacity: "" };
describe("event programs", () => {
  it("keeps any number of separate programs with all details", () => {
    const list = Array.from({ length: 75 }, (_, i) => ({ ...program, id: String(i), title: `Program ${i}` }));
    expect(eventPrograms(JSON.stringify(list))).toEqual(list);
  });
  it("requires a program title", () => { expect(programError({ ...program, title: " " })).toBe("Enter an activation title."); expect(programError(program)).toBeNull(); });
  it("requires an end time after the start when both are supplied", () => { expect(programError({ ...program, endTime: "09:00" })).toBe("End time must be after the start time."); expect(programError({ ...program, endTime: "" })).toBeNull(); });
  it("accepts free and paid activation RSVP prices in dollars", () => {
    for (const [price, cents] of [["", 0], ["0", 0], ["5", 500], ["5.25", 525], ["20", 2000]] as const) {
      expect(programPriceCents(price)).toBe(cents);
      expect(programError({ ...program, price })).toBeNull();
    }
    expect(programPriceCents(undefined)).toBe(0);
    for (const price of ["-1", "1.234", "abc", "100001"]) {
      expect(programPriceCents(price)).toBeNull();
      expect(programError({ ...program, price })).toBe("Enter a price from $0 to $100,000, or leave it blank for free.");
    }
  });
  it("allows unlimited RSVPs or a positive per-activation capacity", () => {
    expect(programError(program)).toBeNull();
    expect(programError({ ...program, capacity: "25" })).toBeNull();
    expect(programError({ ...program, capacity: "0" })).toBe("Enter a capacity from 1 to 100,000, or leave it blank for unlimited.");
    expect(programError({ ...program, capacity: "2.5" })).toBe("Enter a capacity from 1 to 100,000, or leave it blank for unlimited.");
  });
  it("preserves older activations and accepts numeric capacities", () => {
    const { capacity, ...older } = program;
    expect(eventPrograms([older])[0]?.capacity).toBe("");
    expect(eventPrograms([{ ...program, capacity: 40 }])[0]?.capacity).toBe("40");
  });
  it("reads only the registration-linked festival item, not a same-named sibling", () => {
    const details = { schedule: [{ registration_id: "one", name: "Same", programs: JSON.stringify([program]) }, { registration_id: "two", name: "Same", programs: JSON.stringify([{ ...program, title: "Other" }]) }] };
    expect(activationPrograms(details, "one", "schedule")).toEqual([program]);
    expect(activationPrograms(details, "missing", "schedule")).toEqual([]);
  });
  it("handles older events and malformed arrays without inventing programs", () => { expect(eventPrograms(null)).toEqual([]); expect(eventPrograms("broken")).toEqual([]); expect(eventPrograms([null, { name: "Vendor" }])).toEqual([]); });
  it("allows only safe website links", () => { expect(programWebsite("example.com")).toBe("https://example.com/"); expect(programWebsite("javascript:alert(1)")).toBeNull(); expect(programError({ ...program, website: "javascript:alert(1)" })).toBe("Enter a valid http or https website."); });
  it("links the website of the registration-matched festival event in every section", () => {
    for (const section of ["performers", "experiences", "schedule"]) {
      const details = { [section]: [{ registration_id: "one", name: "Same", website: " example.com/details " }, { registration_id: "two", name: "Same", website: "https://other.example.com" }] };
      expect(activationWebsite(details, "one", section)).toBe("https://example.com/details");
      expect(activationWebsite(details, "missing", section)).toBeNull();
    }
  });
  it("omits empty, invalid and older festival event website values", () => {
    for (const website of [undefined, "", "javascript:alert(1)", "not a website"])
      expect(activationWebsite({ performers: [{ registration_id: "one", website }] }, "one", "performers")).toBeNull();
    expect(activationWebsite(null, "one", "performers")).toBeNull();
    expect(activationWebsite({ vendors: [{ registration_id: "one", website: "example.com" }] }, "one", "vendors")).toBeNull();
  });
});
