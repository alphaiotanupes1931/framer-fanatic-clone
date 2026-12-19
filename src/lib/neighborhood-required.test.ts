import { describe, expect, it } from "vitest";
import { neighborhoodError, requiresNeighborhood, NEIGHBORHOOD_REQUIRED_MESSAGE } from "./neighborhood-required";

const options = ["Abell", "Harwood", "York-Homeland"];
const nonVisitor = ["artist", "arts_org", "business", "community_assoc", "group", "resident"];

describe("neighborhood requirement on create pages", () => {
  it.each(nonVisitor)("blocks %s pages with no neighborhood selected", (type) => {
    expect(requiresNeighborhood(type)).toBe(true);
    expect(neighborhoodError(type, "", options)).toBe(NEIGHBORHOOD_REQUIRED_MESSAGE);
    expect(neighborhoodError(type, "   ", options)).toBe(NEIGHBORHOOD_REQUIRED_MESSAGE);
  });

  it.each(nonVisitor)("accepts a listed neighborhood on %s pages", (type) => {
    expect(neighborhoodError(type, "Harwood", options)).toBeNull();
  });

  it("rejects text that is not in the neighborhood list", () => {
    expect(neighborhoodError("artist", "Somewhere Else", options)).toBe(NEIGHBORHOOD_REQUIRED_MESSAGE);
  });

  it("never requires a neighborhood on Visitor pages", () => {
    expect(requiresNeighborhood("visitor")).toBe(false);
    expect(neighborhoodError("visitor", "", options)).toBeNull();
  });
});
