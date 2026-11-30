export function festivalScheduleDates(items: readonly { date: string }[]): string[] {
  return [...new Set(items.map((item) => item.date).filter(Boolean))].sort((a, b) => {
    const first = Date.parse(a);
    const second = Date.parse(b);
    if (Number.isNaN(first)) return Number.isNaN(second) ? a.localeCompare(b) : 1;
    if (Number.isNaN(second)) return -1;
    return first - second;
  });
}