import { describe, expect, it } from "vitest";
import { linkVendorBusiness, mentionQuery, unlinkVendorBusiness, vendorBusinessSearch, vendorBusinessSlug, refreshVendorBusinesses, vendorBusinessIds } from "./festival-vendor";

const business = { id: "business-id", name: "Existing Business", slug: "existingbusiness", subtype: "Food", avatar_url: "logo.jpg", tagline: "Fresh food", bio: "Full bio", website: "https://existingbusiness.com" };
describe("festival vendor business mentions", () => {
  it("uses a linked business's updated description", () => {
    const vendor = linkVendorBusiness({}, business);
    expect(refreshVendorBusinesses([vendor], [{ ...business, tagline: "Updated description" }])[0]?.description).toBe("Updated description");
  });
  it("uses a linked business's updated actual website", () => {
    const vendor = linkVendorBusiness({}, business);
    expect(refreshVendorBusinesses([vendor], [{ ...business, website: "https://newwebsite.com" }])[0]?.website).toBe("https://newwebsite.com");
  });
  it("refreshes the business name, handle, photo and category without changing the booth", () => {
    const vendor = { ...linkVendorBusiness({}, business), booth: "14" };
    expect(refreshVendorBusinesses([vendor], [{ ...business, name: "Renamed Business", slug: "renamedbusiness", avatar_url: "new-logo.jpg", subtype: "Creative" }])[0]).toMatchObject({ name: "Renamed Business", organization_slug: "renamedbusiness", image: "new-logo.jpg", category: "Creative", booth: "14" });
  });
  it("clears a removed website rather than retaining a stale one", () => {
    expect(refreshVendorBusinesses([linkVendorBusiness({}, business)], [{ ...business, website: null }])[0]?.website).toBe("");
  });
  it("leaves manual vendors and unavailable businesses unchanged", () => {
    const manual = { name: "Outside vendor", website: "https://outsidevendor.com", organization_id: "", description: "Manual description" };
    const linked = linkVendorBusiness({}, business);
    expect(refreshVendorBusinesses([manual], [business])).toEqual([manual]);
    expect(refreshVendorBusinesses([linked], [])).toEqual([linked]);
  });
  it("fetches a linked business only once across vendor and food lists", () => {
    expect(vendorBusinessIds([{ organization_id: "business-id" }, { organization_id: "" }, { organization_id: "business-id" }])).toEqual(["business-id"]);
  });
  it("links tagged vendors to their selected business page", () => {
    expect(vendorBusinessSlug(linkVendorBusiness({}, business))).toBe("existingbusiness");
  });
  it("converts an existing manual vendor to a business while keeping its booth", () => {
    const manualVendor = { name: "Outside vendor", organization_id: "", organization_slug: "", image: "old-photo.jpg", category: "Art", description: "Old description", website: "https://oldvendor.com", booth: "14" };
    const edited = linkVendorBusiness(manualVendor, business);
    expect(edited).toMatchObject({ name: "Existing Business", organization_id: "business-id", organization_slug: "existingbusiness", image: "logo.jpg", category: "Food", description: "Fresh food", website: "https://existingbusiness.com", booth: "14" });
    expect(vendorBusinessSlug(edited)).toBe("existingbusiness");
  });
  it("leaves manually entered vendors without a business link", () => {
    expect(vendorBusinessSlug(unlinkVendorBusiness(linkVendorBusiness({}, business), "Outside vendor"))).toBeNull();
    expect(vendorBusinessSlug({ organization_id: "", organization_slug: "existingbusiness" })).toBeNull();
    expect(vendorBusinessSlug({ organization_id: "business-id", organization_slug: "" })).toBeNull();
  });
  it("searches with @ while leaving outside vendor names manual", () => {
    expect(mentionQuery("@Existing")).toBe("Existing");
    expect(mentionQuery("@")).toBe("");
    expect(mentionQuery("Outside vendor")).toBeNull();
  });
  it("matches a business handle even when its display name contains spaces", () => {
    expect(vendorBusinessSearch("brothernance")).toBe("name.ilike.%brothernance%,slug.ilike.%brothernance%");
    expect(vendorBusinessSearch("Brother Nance")).toBe("name.ilike.%Brother Nance%,slug.ilike.%BrotherNance%");
  });
  it("links a selected business and fills its existing details", () => {
    expect(linkVendorBusiness({}, business)).toEqual({ name: "Existing Business", organization_id: "business-id", organization_slug: "existingbusiness", image: "logo.jpg", category: "Food", description: "Fresh food", website: "https://existingbusiness.com" });
  });
  it("replaces the previous photo when selecting another business", () => {
    const previous = unlinkVendorBusiness({ image: "previous-logo.jpg" }, "@Existing");
    expect(linkVendorBusiness(previous, business).image).toBe("logo.jpg");
  });
  it("replaces the previous category when selecting another business", () => {
    expect(linkVendorBusiness({ category: "Jewelry" }, business).category).toBe("Food");
  });
  it("replaces the previous description when selecting another business", () => {
    expect(linkVendorBusiness({ description: "Previous vendor bio" }, business).description).toBe("Fresh food");
  });
  it("replaces the previous website when selecting another business", () => {
    expect(linkVendorBusiness({ website: "/b/previousbusiness" }, business).website).toBe("https://existingbusiness.com");
  });
  it("leaves Website blank when the selected business has no actual website", () => {
    expect(linkVendorBusiness({ website: "https://previousbusiness.com" }, { ...business, website: null }).website).toBe("");
  });
  it("keeps the festival booth number when replacing business details", () => {
    expect(linkVendorBusiness({ booth: "4" }, business)).toMatchObject({ booth: "4" });
  });
  it("clears previous details when the new business has no photo, category or description", () => {
    expect(linkVendorBusiness({ image: "old.jpg", category: "Jewelry", description: "Old bio" }, { ...business, avatar_url: null, subtype: null, tagline: null, bio: null })).toMatchObject({ image: "", category: "", description: "" });
  });
  it("clears the linked page when switching to a manual vendor", () => {
    expect(unlinkVendorBusiness(linkVendorBusiness({}, business), "Outside vendor")).toMatchObject({ name: "Outside vendor", organization_id: "", organization_slug: "", website: "" });
  });
});
