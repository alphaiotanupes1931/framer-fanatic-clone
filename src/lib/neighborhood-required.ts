// Every create page flow needs a Baltimore neighborhood except Visitor pages,
// which record a home city instead.
export const NEIGHBORHOOD_REQUIRED_MESSAGE = "Select a neighborhood.";

export function requiresNeighborhood(pageType: string): boolean {
  return pageType !== "visitor";
}

/** Inline error for a create form, or null when the choice is acceptable. */
export function neighborhoodError(pageType: string, value: string, options: readonly string[]): string | null {
  if (!requiresNeighborhood(pageType)) return null;
  const chosen = value.trim();
  // Only a value from the shared list counts; typed or prefilled text does not.
  if (!chosen || !options.includes(chosen)) return NEIGHBORHOOD_REQUIRED_MESSAGE;
  return null;
}
