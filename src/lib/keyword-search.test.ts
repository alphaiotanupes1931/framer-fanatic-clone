import { describe, expect, it } from "vitest";
import { matchesKeywords } from "./keyword-search";

describe("tab keyword search", () => {
  it("matches keywords from any nested text field", () => {
    const item = { name: "Opening parade", details: { venue: "Patriot Plaza", description: "Local drumline" } };
    expect(matchesKeywords("drumline patriot", item)).toBe(true);
    expect(matchesKeywords("missing", item)).toBe(false);
  });

  it("requires every keyword and ignores case and extra whitespace", () => {
    expect(matchesKeywords("  FOOD   vegan ", { category: "Food", description: "Vegan options" })).toBe(true);
    expect(matchesKeywords("food gluten", { category: "Food", description: "Vegan options" })).toBe(false);
  });

  it("shows everything for an empty search", () => {
    expect(matchesKeywords("", null)).toBe(true);
  });
});
