export interface OrgAccessInput {
  orgType: string;
  isOwner: boolean;
  isAdmin: boolean;
  isStaffSession: boolean;
  me: string | null;
  publicPreview: boolean;
}

export interface EffectiveOrgAccess {
  canTogglePublicView: boolean;
  isPublicPreview: boolean;
  isOwner: boolean;
  canManage: boolean;
  isStaffSession: boolean;
  me: string | null;
}

/** Only page owners and admins on business pages may toggle Public view. */
export function canUseBusinessPublicView(
  input: Pick<OrgAccessInput, "orgType" | "isOwner" | "isAdmin" | "isStaffSession">,
): boolean {
  return input.orgType === "business" && !input.isStaffSession && (input.isOwner || input.isAdmin);
}

/** Resolves effective page permissions, hiding all owner/admin/private controls in Public view. */
export function effectiveOrgAccess(input: OrgAccessInput): EffectiveOrgAccess {
  const canTogglePublicView = canUseBusinessPublicView(input);
  const isPublicPreview = canTogglePublicView && input.publicPreview;
  if (isPublicPreview) {
    return {
      canTogglePublicView,
      isPublicPreview: true,
      isOwner: false,
      canManage: false,
      isStaffSession: false,
      me: null,
    };
  }
  return {
    canTogglePublicView,
    isPublicPreview: false,
    isOwner: input.isOwner,
    canManage: input.isOwner || input.isAdmin || input.isStaffSession,
    isStaffSession: input.isStaffSession,
    me: input.me,
  };
}