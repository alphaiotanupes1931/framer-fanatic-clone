import { describe, expect, it } from "vitest";
import { linkVendorBusiness, mentionQuery, unlinkVendorBusiness, vendorBusinessSearch } from "./festival-vendor";

const business = { id: "business-id", name: "Existing Business", slug: "existingbusiness", subtype: "Food", avatar_url: "logo.jpg", tagline: "Fresh food", bio: "Full bio" };
describe("festival vendor business mentions", () => {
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
    expect(linkVendorBusiness({}, business)).toEqual({ name: "Existing Business", organization_id: "business-id", organization_slug: "existingbusiness", image: "logo.jpg", category: "Food", description: "Fresh food", website: "/b/existingbusiness" });
  });
  it("preserves organizer photo, category and description", () => {
    expect(linkVendorBusiness({ image: "custom.jpg", category: "Jewelry", description: "At booth 4", booth: "4" }, business)).toMatchObject({ image: "custom.jpg", category: "Jewelry", description: "At booth 4", booth: "4", organization_id: "business-id" });
  });
  it("clears the linked page when switching to a manual vendor", () => {
    expect(unlinkVendorBusiness(linkVendorBusiness({}, business), "Outside vendor")).toMatchObject({ name: "Outside vendor", organization_id: "", organization_slug: "", website: "" });
  });
});
