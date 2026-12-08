import { describe, expect, it } from "vitest";
import { pickerDate, clockValue, clockFromParts, clockLabel, localPickerValue, scheduleRange, scheduleRangeLabel, festivalHourRows } from "./date-time-picker";
describe("date and time picker values", () => {
  it("keeps date-only values on their selected local calendar day", () => {
    const date = pickerDate("2026-12-20");
    expect(date?.getDate()).toBe(20);
    expect(localPickerValue(date, "", "date")).toBe("2026-12-20");
  });
  it("preserves local datetime values without converting them to UTC", () => { expect(localPickerValue(pickerDate("2026-12-20T13:45"), "13:45", "datetime")).toBe("2026-12-20T13:45"); });
  it("maps midnight and noon correctly and supports every minute", () => {
    expect(clockFromParts("12", "00", "AM")).toBe("00:00");
    expect(clockFromParts("12", "00", "PM")).toBe("12:00");
    expect(clockFromParts("1", "37", "PM")).toBe("13:37");
    expect(clockLabel("00:00")).toBe("12:00 AM");
  });
  it("recognizes existing human-readable times without changing stored values", () => { expect(clockValue("1:30 pm")).toBe("13:30"); expect(clockValue("9am")).toBe("09:00"); expect(clockValue("25:00")).toBe(""); });
  it("does not guess dates for custom legacy festival labels", () => { expect(pickerDate("Sat May 29, Sun May 30")).toBeUndefined(); expect(scheduleRange("Sat May 29, Sun May 30")).toEqual({date:"",endDate:"",time:"",endTime:""}); expect(pickerDate("2026-02-30")).toBeUndefined(); });
  it("round-trips selected multi-day schedules and times", () => {
    const selected = {date:"2026-12-20",endDate:"2026-12-21",time:"13:00",endTime:"22:15"};
    expect(scheduleRange(scheduleRangeLabel(selected))).toEqual(selected);
  });
  it("loads existing festival daily hours without changing their source text", () => {
    const source = "Fri 11am-9pm, Sat 11am-9pm";
    expect(festivalHourRows(source)).toEqual([{day:"Fri",start:"11:00",end:"21:00"},{day:"Sat",start:"11:00",end:"21:00"}]);
  });
  it("does not invent a datetime before a date is selected", () => { expect(localPickerValue(undefined,"12:00","datetime")).toBe(""); });
});
