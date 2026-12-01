import { orgPath } from "./org-paths";

export type VendorBusiness = {
  id: string; name: string; slug: string; subtype: string | null;
  avatar_url: string | null; tagline: string | null; bio: string | null;
  website: string | null;
};

export function mentionQuery(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.startsWith("@") ? trimmed.slice(1).trim() : null;
}

export function vendorBusinessSlug(vendor: { organization_id: string; organization_slug: string }): string | null {
  return vendor.organization_id.trim() && vendor.organization_slug.trim() ? vendor.organization_slug.trim() : null;
}

export function vendorBusinessSearch(query: string): string {
  const name = query.replace(/[%_\\(),."']/g, " ").replace(/\s+/g, " ").trim();
  const handle = query.replace(/[^a-z0-9]/gi, "");
  return `name.ilike.%${name}%,slug.ilike.%${handle || name}%`;
}

export function linkVendorBusiness(form: Record<string, string>, business: VendorBusiness) {
  return {
    ...form,
    name: business.name,
    organization_id: business.id,
    organization_slug: business.slug,
    image: business.avatar_url || "",
    category: business.subtype || "",
    description: business.tagline || business.bio || "",
    website: business.website?.trim() || "",
  };
}

export function vendorBusinessIds(items: readonly Record<string, string>[]): string[] {
  return [...new Set(items.map((item) => item['organization_id']?.trim()).filter((id): id is string => !!id))].sort();
}

export function refreshVendorBusinesses<T extends Record<string, string>>(items: readonly T[], businesses: readonly VendorBusiness[]): T[] {
  const byId = new Map(businesses.map((business) => [business.id, business]));
  return items.map((item) => {
    const business = byId.get(item['organization_id'] || "");
    return business ? { ...item, ...linkVendorBusiness(item, business) } : item;
  });
}

export function unlinkVendorBusiness(form: Record<string, string>, name: string) {
  const previousPage = form['organization_slug'] ? orgPath("business", form['organization_slug']) : null;
  return { ...form, name, organization_id: "", organization_slug: "", website: form['organization_id'] || form['website'] === previousPage ? "" : form['website'] || "" };
}
