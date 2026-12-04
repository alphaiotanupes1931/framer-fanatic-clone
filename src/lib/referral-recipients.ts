const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Invite links always point at the public domain, never the preview host.
export const REFERRAL_PUBLIC_SITE_URL = "https://planetbaltimore.com";

export function buildReferralInviteUrl(username?: string | null, token?: string, groupSlug?: string): string {
  const url = new URL("/invite", REFERRAL_PUBLIC_SITE_URL);
  if (username) url.searchParams.set("ref", username);
  if (token) url.searchParams.set("iv", token);
  if (groupSlug) url.searchParams.set("g", groupSlug);
  return url.toString();
}

export function parseReferralEmails(raw: string): string[] {
  return Array.from(new Set((raw.match(EMAIL_RE) ?? []).map((email) => email.toLowerCase())));
}

export function removeReferralEmails(raw: string, removed: string[]): string {
  const excluded = new Set(removed.map((email) => email.toLowerCase()));
  return parseReferralEmails(raw).filter((email) => !excluded.has(email)).join("\n");
}

export const referralRecipientsKey = (userId: string) => `planetbaltimore:referral-recipients:${userId}`;