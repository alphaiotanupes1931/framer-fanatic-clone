import { ReferralNetworkDialog } from "@/components/referral-network-dialog";

interface InviteFriendsDialogProps {
  open: boolean;
  onClose: () => void;
  inviteUrl?: string;
  profile?: {
    id?: string;
    username?: string | null;
    display_name?: string | null;
  } | null;
  /** When the invite comes from a group, association, or org page. */
  group?: { slug: string; name: string };
}

/** Invite Friends shares the Referral Network dialog so points, tiers, tabs, and links stay identical. */
export function InviteFriendsDialog({ open, onClose, profile, group }: InviteFriendsDialogProps) {
  return (
    <ReferralNetworkDialog
      open={open}
      onClose={onClose}
      {...(profile !== undefined ? { profile } : {})}
      {...(group ? { group } : {})}
      title={group ? `Invite Friends to ${group.name}` : "Invite Friends"}
    />
  );
}