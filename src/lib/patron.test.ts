import { describe, expect, it } from "vitest";
import { patronAmountForInterval } from "./patron";

const settings = { patron_monthly_cents: 700, patron_yearly_cents: 7000 };

describe("Patron checkout amounts", () => {
  it("uses the artist's saved monthly amount", () => {
    expect(patronAmountForInterval(settings, "monthly")).toBe(700);
  });

  it("uses the artist's saved yearly amount", () => {
    expect(patronAmountForInterval(settings, "yearly")).toBe(7000);
  });

  it("does not allow a one-time payment to become a Patron subscription", () => {
    expect(() => patronAmountForInterval(settings, "once")).toThrow("Choose monthly or yearly");
  });

  it("blocks checkout when the artist has not configured the interval", () => {
    expect(() => patronAmountForInterval({ ...settings, patron_monthly_cents: null }, "monthly")).toThrow("has not set a monthly");
  });
});
