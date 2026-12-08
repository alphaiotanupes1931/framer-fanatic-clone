function searchableText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(searchableText).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(searchableText).join(" ");
  return "";
}

/** Matches every keyword against all text and numeric fields in a tab item. */
export function matchesKeywords(query: string, ...values: unknown[]): boolean {
  const keywords = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!keywords.length) return true;
  const haystack = values.map(searchableText).join(" ").toLocaleLowerCase();
  return keywords.every((keyword) => haystack.includes(keyword));
}
