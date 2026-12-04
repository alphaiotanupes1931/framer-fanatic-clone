import { describe, expect, it } from "vitest";
import { canUseBusinessPublicView, effectiveOrgAccess } from "./org-public-view";

describe("business public view access", () => {
  it("allows business owners and admins to toggle Public view and strips all owner controls", () => {
    const ownerPreview = effectiveOrgAccess({
      orgType: "business",
      isOwner: true,
      isAdmin: false,
      isStaffSession: false,
      me: "owner-1",
      publicPreview: true,
    });
    expect(ownerPreview).toEqual({
      canTogglePublicView: true,
      isPublicPreview: true,
      isOwner: false,
      canManage: false,
      isStaffSession: false,
      me: null,
    });

    const adminPreview = effectiveOrgAccess({
      orgType: "business",
      isOwner: false,
      isAdmin: true,
      isStaffSession: false,
      me: "admin-1",
      publicPreview: true,
    });
    expect(adminPreview.canTogglePublicView).toBe(true);
    expect(adminPreview.isPublicPreview).toBe(true);
    expect(adminPreview.canManage).toBe(false);
    expect(adminPreview.me).toBeNull();
  });

  it("blocks Public view toggle for visitors, non-owners, staff sessions, and non-business pages", () => {
    expect(canUseBusinessPublicView({ orgType: "business", isOwner: false, isAdmin: false, isStaffSession: false })).toBe(false);
    expect(canUseBusinessPublicView({ orgType: "business", isOwner: false, isAdmin: false, isStaffSession: true })).toBe(false);
    expect(canUseBusinessPublicView({ orgType: "group", isOwner: true, isAdmin: false, isStaffSession: false })).toBe(false);
    expect(canUseBusinessPublicView({ orgType: "artist", isOwner: true, isAdmin: false, isStaffSession: false })).toBe(false);

    const visitorWithQuery = effectiveOrgAccess({
      orgType: "business",
      isOwner: false,
      isAdmin: false,
      isStaffSession: false,
      me: null,
      publicPreview: true,
    });
    expect(visitorWithQuery.isPublicPreview).toBe(false);
    expect(visitorWithQuery.canTogglePublicView).toBe(false);
    expect(visitorWithQuery.canManage).toBe(false);
  });
});