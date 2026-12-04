export type PatronInterval = "monthly" | "yearly";

export function patronAmountForInterval(
  settings: { patron_monthly_cents: number | null; patron_yearly_cents: number | null },
  interval: "once" | PatronInterval,
): number {
  if (interval === "once") throw new Error("Choose monthly or yearly Patron support.");
  const amount = interval === "monthly"
    ? settings.patron_monthly_cents
    : settings.patron_yearly_cents;
  if (!amount || amount < 100) {
    throw new Error(`The artist has not set a ${interval} Patron amount yet.`);
  }
  return amount;
}
