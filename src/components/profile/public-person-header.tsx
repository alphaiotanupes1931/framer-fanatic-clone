import type { ReactNode } from "react";
import { MapPin, Globe, UserCheck, UserPlus, MessageCircle } from "lucide-react";
import { Img } from "@/components/shared/smart-img";
import { RichHtml } from "@/components/rich-html";
import { ShareButtons } from "@/components/shared/share-buttons";
import { PageQrCodeButton } from "@/components/shared/page-qr-code";
import { titleCase } from "@/lib/utils";
import { formatCategory } from "@/lib/format-category";

type HeaderProfile = { id: string; display_name: string | null; username: string | null; avatar_url: string | null; bio: string | null; neighborhood: string | null; role: string | null; category: string | null; website: string | null };
export function PublicPersonHeader({ profile, stats, isFollowing = false, showActions = true, preview = false, onAvatar, onFollow, onMessage, onFollowList, nameExtras, metadata }: {
  profile: HeaderProfile;
  stats: { posts: number; followers: number; following: number; referrals?: number };
  isFollowing?: boolean;
  showActions?: boolean;
  preview?: boolean;
  onAvatar: () => void;
  onFollow?: () => void;
  onMessage?: () => void;
  onFollowList: (mode: "followers" | "following" | "referrals") => void;
  nameExtras?: ReactNode;
  metadata?: ReactNode;
}) {
  const hashtags = (() => {
    if (!profile) return [] as string[];
    const fromBio = Array.from(new Set((profile.bio || "").match(/#[A-Za-z0-9_]+/g) || []));
    if (fromBio.length) return fromBio;
    const cat = formatCategory(profile.category, profile.role);
    const parts: string[] = [];
    if (cat) parts.push(`#${cat.toLowerCase().replace(/\s+/g, "")}`);
    if (profile.neighborhood) parts.push(`#${profile.neighborhood.toLowerCase().replace(/\s+/g, "")}`);
    if (profile.role) parts.push(`#${profile.role.toLowerCase()}`);
    return Array.from(new Set(parts));
  })();
  return <div className="min-w-0" data-testid="public-person-header">
      {/* Avatar uses the same placement as the account owner's profile. */}
      <div className="relative mt-4">
        <div className="relative inline-block">
          <button
            type="button"
            onClick={() => profile.avatar_url && onAvatar()}
            disabled={!profile.avatar_url}
            aria-label={profile.avatar_url ? `View ${profile.display_name || profile.username} profile photo` : "No profile photo"}
            className="relative h-20 w-20 overflow-hidden rounded-full bg-neutral-200 ring-4 ring-background disabled:cursor-default sm:h-24 sm:w-24"
          >
            {profile.avatar_url && (
              <Img src={profile.avatar_url} alt={profile.display_name || ""} className="h-full w-full object-cover" loading="lazy" decoding="async" />
            )}
          </button>
        </div>
      </div>

      {/* Name + meta */}
      <div className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="break-words text-2xl font-bold leading-tight text-neutral-900 sm:text-[26px]">
            {titleCase(profile.display_name) || profile.username}
          </h1>
          {profile.username && (
            <p className="w-full break-words text-sm text-muted-foreground">@{profile.username}</p>
          )}
          {nameExtras}
        </div>
        {/* Category + actions moved below the name */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ShareButtons
            path={`/${profile.username}`}
            title={profile.display_name || profile.username || ""}
            size="sm"
            buttonClassName="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-700 hover:text-[#d4580a]"
            preview={{
              type: "profile",
              id: profile.username || "",
              url: `/${profile.username}`,
              title: profile.display_name || profile.username || "",
              excerpt: profile.bio || null,
              image: profile.avatar_url || null,
            }}
          />
          <PageQrCodeButton
            path={`/${profile.username || profile.id}`}
            pageName={profile.display_name || profile.username || "this profile"}
          />
        </div>
        {showActions && (
          <div className="mt-3 flex items-center gap-2" data-testid="profile-contact-actions">
            <button
              type="button"
              disabled={preview}
              onClick={onFollow}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                isFollowing ? "bg-white text-neutral-700" : "bg-white text-neutral-800 hover:text-[#d4580a]"
              }`}
            >
              {isFollowing ? <><UserCheck className="h-4 w-4" /> Following</> : <><UserPlus className="h-4 w-4" /> Follow</>}
            </button>
            <button type="button" disabled={preview} onClick={onMessage} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 hover:border-[#d4580a] hover:text-[#d4580a]">
              <MessageCircle className="h-4 w-4" /> Message
            </button>
          </div>
        )}
        {profile.bio && (
          /<[a-z][\s\S]*>/i.test(profile.bio) ? (
            <RichHtml html={profile.bio} className="mt-3 max-w-3xl text-[15px] text-neutral-700" />
          ) : (
            <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-neutral-700 whitespace-pre-wrap">{profile.bio}</p>
          )
        )}
        {metadata ?? (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-500">
            {profile.neighborhood && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {profile.neighborhood}</span>}
            {profile.website && <a href={profile.website.startsWith("http") ? profile.website : `https://${profile.website}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-[#d4580a]"><Globe className="h-4 w-4" /> Website</a>}
          </div>
        )}

        {/* Stats */}
        <div className="mt-5 grid grid-cols-4 gap-2 text-center text-xs sm:flex sm:gap-10 sm:text-left sm:text-sm">
          <div>
            <div className="text-base font-bold text-neutral-900 sm:text-lg">{stats.posts}</div>
            <div className="text-neutral-500">Posts</div>
          </div>
          <button type="button" onClick={() => onFollowList("followers")} className="hover:text-[#d4580a]">
            <div className="text-base font-bold text-neutral-900 sm:text-lg">{stats.followers}</div>
            <div className="text-neutral-500">Followers</div>
          </button>
          <button type="button" onClick={() => onFollowList("following")} className="hover:text-[#d4580a]">
            <div className="text-base font-bold text-neutral-900 sm:text-lg">{stats.following}</div>
            <div className="text-neutral-500">Following</div>
          </button>
          <button type="button" onClick={() => onFollowList("referrals")} className="hover:text-[#d4580a]">
            <div className="text-base font-bold text-neutral-900 sm:text-lg">{stats.referrals}</div>
            <div className="text-neutral-500">Referrals</div>
          </button>
        </div>

        {hashtags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {hashtags.map((h) => (
              <span key={h} className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700">{h}</span>
            ))}
          </div>
        )}

      </div>
    </div>;
}
