import { siteUrl } from "@/lib/utils";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, MessageCircle, MoreHorizontal, Trash2, Bookmark, Star, TrendingUp, Send, Share2, ChevronLeft, ChevronRight, Pencil, Repeat2 } from "lucide-react";
import { Flag, Link2 as LinkIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { timeAgo } from "@/lib/text-utils";
import { X } from "lucide-react";
import { ReportDialog } from "@/components/report-dialog";
import { LikesListDialog } from "@/components/likes-list-dialog";
import { ShareToUsersDialog } from "@/components/share-to-users-dialog";
import { externalShare } from "@/lib/share-preview";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { Img, SmartAvatarImage, SmartVideo, SmartAudio } from "@/components/shared/smart-img";
import { PosterVideo } from "@/components/shared/poster-video";
import { useReaction } from "@/hooks/use-reaction";
import { FollowButton } from "@/components/shared/follow-button";
import { MentionText } from "@/components/shared/mention-text";
import { MentionField } from "@/components/shared/mention-input";
import { RepostEmbed } from "@/components/shared/repost-embed";
import { myRepostId, toggleRepostPost } from "@/lib/repost";
import { Facepile } from "@/components/shared/facepile";
import { OrgLink } from "@/components/org/org-link";
import {
  invalidatePostEngagement,
  loadMyRepostStatus,
  loadPostLikes,
  loadPostReposts,
  setCachedMyRepostStatus,
} from "@/lib/feed-batch";

type Post = {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  video_url?: string | null;
  media_urls?: string[] | null;
  music_url?: string | null;
  post_type?: string | null;
  link_url?: string | null;
  link_title?: string | null;
  link_description?: string | null;
  bg_color?: string | null;
  text_color?: string | null;
  font_size?: string | null;
  likes_count: number | null;
  comments_count: number | null;
  neighborhood: string | null;
  created_at: string;
  author_name?: string;
  author_avatar?: string | null;
  author_username?: string | null;
  author_page_type?: string | null;
  author_page_slug?: string | null;
  neighborhood_name?: string | null;
  is_founder?: boolean;
  tag?: string | null;
  category?: string | null;
  featured?: boolean | null;
  featured_at?: string | null;
  repost_of_post_id?: string | null;
  repost_of_event_id?: string | null;
};

export function PostCard({ post, currentUserId, onDelete, onPinnedChange, reason }: {
  post: Post;
  currentUserId?: string;
  onDelete?: (id: string) => void;
  onPinnedChange?: (id: string, pinned: boolean, pinnedAt: string | null) => void;
  reason?: string;
}) {
  const navigate = useNavigate();
  const [likes, setLikes] = useState(post.likes_count ?? 0);
  // Likes and comments belong to this card itself. A repost keeps its own
  // conversation, separate from the original post it points at.
  const originalPostId = post.repost_of_post_id ?? post.id;
  const { liked, saved, setLiked, setSaved } = useReaction(post.id, currentUserId);
  const [lightbox, setLightbox] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<{ id: string; body: string; user_id: string; created_at: string; author_name?: string; author_avatar?: string | null }[]>([]);
  const [newComment, setNewComment] = useState("");
  const [commentCount, setCommentCount] = useState(post.comments_count ?? 0);
  const [reportOpen, setReportOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [mediaIdx, setMediaIdx] = useState(0);
  const isAdmin = useIsAdmin();
  const [reposting, setReposting] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [likerIds, setLikerIds] = useState<string[]>([]);
  const [reposterIds, setReposterIds] = useState<string[]>([]);
  const [repostsOpen, setRepostsOpen] = useState(false);
  const [repostCount, setRepostCount] = useState(0);
  const isRepost = !!(post.repost_of_post_id || post.repost_of_event_id);
  const [isFeatured, setIsFeatured] = useState(!!post.featured);
  const [featuring, setFeaturing] = useState(false);
  const authorProfilePath = post.author_username ? { to: "/$username" as const, params: { username: post.author_username } } : null;

  const toggleFeatured = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!isAdmin || featuring) return;
    setFeaturing(true);
    const next = !isFeatured;
    const pinnedAt = next ? new Date().toISOString() : null;
    setIsFeatured(next);
    const { error } = await supabase.rpc("admin_toggle_content_pin", {
      _content_type: "post",
      _content_id: post.id,
      _pinned: next,
    });
    setFeaturing(false);
    if (error) { setIsFeatured(!next); toast.error(error.message); return; }
    onPinnedChange?.(post.id, next, pinnedAt);
    toast.success(next ? "Featured" : "Unfeatured");
  };

  // Build unified media list. Prefer media_urls; fall back to legacy image_url / video_url.
  const { mediaList, videoPoster } = (() => {
    const list: { url: string; kind: "image" | "video" }[] = [];
    const inferKind = (u: string): "image" | "video" =>
      /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(u) ? "video" : "image";
    if (post.media_urls && post.media_urls.length) {
      for (const u of post.media_urls) list.push({ url: u, kind: inferKind(u) });
    } else {
      if (post.image_url) list.push({ url: post.image_url, kind: "image" });
      if (post.video_url) list.push({ url: post.video_url, kind: "video" });
    }
    // Video posts: photos are the video's thumbnail, not separate slides.
    const videos = list.filter((m) => m.kind === "video");
    if ((post as { post_type?: string | null }).post_type === "video" && videos.length) {
      const img = list.find((m) => m.kind === "image");
      return { mediaList: videos, videoPoster: img?.url ?? null };
    }
    return { mediaList: list, videoPoster: null as string | null };
  })();
  const current = mediaList[mediaIdx];
  const prevMedia = () => setMediaIdx((i) => (i - 1 + mediaList.length) % mediaList.length);
  const nextMedia = () => setMediaIdx((i) => (i + 1) % mediaList.length);

  const toggleLike = async () => {
    if (!currentUserId) { toast.error("Sign in to like"); return; }
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikes((n) => n + (wasLiked ? -1 : 1));
    const res = wasLiked
      ? await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", currentUserId)
      : await supabase.from("post_likes").insert({ post_id: post.id, user_id: currentUserId });
    if (res.error) {
      setLiked(wasLiked);
      setLikes((n) => n + (wasLiked ? 1 : -1));
    } else {
      invalidatePostEngagement(post.id, originalPostId);
    }
  };

  // Who liked and who reposted, for the little photo stacks under the post.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [likeRows, repostRows, commentRows] = await Promise.all([
        loadPostLikes(post.id),
        loadPostReposts(originalPostId),
        post.repost_of_post_id
          ? supabase.from("post_comments").select("id", { count: "exact", head: true }).eq("post_id", post.id)
          : Promise.resolve({ count: null } as { count: number | null }),
      ]);
      if (cancelled) return;
      setLikerIds(likeRows.userIds);
      setReposterIds(repostRows.userIds);
      setRepostCount(repostRows.count);
      if (post.repost_of_post_id) setLikes(likeRows.count);
      if (post.repost_of_post_id && typeof commentRows.count === "number") setCommentCount(commentRows.count);
    })();
    return () => { cancelled = true; };
  }, [post.id, originalPostId, post.repost_of_post_id, likes, reposted]);

  // Instagram style toggle: highlighted while it is on your page, click to undo.
  useEffect(() => {
    let cancelled = false;
    if (!currentUserId) { setReposted(false); return; }
    const targetPost = post.repost_of_post_id ?? (post.repost_of_event_id ? null : post.id);
    void loadMyRepostStatus(currentUserId, { postId: targetPost, eventId: post.repost_of_event_id ?? null }).then(
      (isReposted) => {
        if (!cancelled) setReposted(isReposted);
      },
    );
    return () => { cancelled = true; };
  }, [currentUserId, post.id, post.repost_of_post_id, post.repost_of_event_id]);

  const doRepost = async () => {
    if (!currentUserId) { toast.error("Sign in to repost"); return; }
    if (reposting) return;
    setReposting(true);
    const next = !reposted;
    setReposted(next);
    try {
      const now = await toggleRepostPost(post.id);
      setReposted(now);
      const targetPost = post.repost_of_post_id ?? (post.repost_of_event_id ? null : post.id);
      setCachedMyRepostStatus(currentUserId, { postId: targetPost, eventId: post.repost_of_event_id ?? null }, now);
      invalidatePostEngagement(post.id, originalPostId);
      toast.success(now ? "Reposted to your page" : "Repost removed");
    } catch (e) {
      setReposted(!next);
      toast.error(e instanceof Error ? e.message : ((e as any)?.message || "Could not repost"));
    } finally {
      setReposting(false);
    }
  };


  const share = () => setShareOpen(true);
  const postUrl = siteUrl(`/posts/${post.id}`);
  const sendExternal = () => void externalShare(postUrl, post.content?.slice(0, 80) || "A post on Planet Baltimore");

  const toggleSave = async () => {
    if (!currentUserId) { toast.error("Sign in to save"); return; }
    const wasSaved = saved;
    setSaved(!wasSaved);
    const res = wasSaved
      ? await supabase.from("post_saves").delete().eq("post_id", post.id).eq("user_id", currentUserId)
      : await supabase.from("post_saves").insert({ post_id: post.id, user_id: currentUserId });
    if (res.error) { setSaved(wasSaved); toast.error(res.error.message); }
    else toast.success(wasSaved ? "Removed from saved" : "Saved");
  };

  const loadComments = async () => {
    const { data } = await supabase
      .from("post_comments")
      .select("id, body, user_id, created_at")
      .eq("post_id", post.id)
      .order("created_at", { ascending: true })
      .limit(100);
    const rows = data ?? [];
    const ids = Array.from(new Set(rows.map((r) => r.user_id)));
    let byId = new Map<string, { display_name: string | null; username: string | null; avatar_url: string | null }>();
    if (ids.length) {
      const { data: profs } = await supabase.rpc("public_profiles_by_ids", { _ids: ids });
      byId = new Map((profs ?? []).map((p: { id: string; display_name: string | null; username: string | null; avatar_url: string | null }) => [p.id, p]));
    }
    setComments(rows.map((r) => ({
      ...r,
      author_name: byId.get(r.user_id)?.display_name || byId.get(r.user_id)?.username || "Someone",
      author_avatar: byId.get(r.user_id)?.avatar_url ?? null,
    })));
  };

  const openComments = async () => {
    setCommentsOpen(true);
    await loadComments();
  };

  const submitComment = async () => {
    if (!currentUserId) { toast.error("Sign in to comment"); return; }
    const text = newComment.trim();
    if (!text) return;
    const { error } = await supabase.from("post_comments").insert({ post_id: post.id, user_id: currentUserId, body: text });
    if (error) { toast.error(error.message); return; }
    setNewComment("");
    setCommentCount((n) => n + 1);
    await loadComments();
  };

  const isMine = currentUserId && currentUserId === post.user_id;
  const authorName = post.author_name || "Someone";
  const initial = authorName.slice(0, 1).toUpperCase();

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-sm transition-all duration-200 hover:shadow-md">
      {reason && (
        <div className="order-1 px-5 pt-3">
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">
            <TrendingUp className="h-3 w-3" /> {reason}
          </span>
        </div>
      )}
      {isRepost && (
        <div className="order-0 flex items-center gap-1.5 px-5 pt-3 text-xs font-medium text-muted-foreground">
          <Repeat2 className="h-3.5 w-3.5" /> {(post.author_name || "Someone")} reposted
        </div>
      )}
      <header className="order-4 mx-3 mb-1 mt-1 flex items-center gap-2.5 rounded-xl bg-muted/40 px-3 py-2 sm:mx-5">
        {post.author_page_slug ? (
          <OrgLink type={post.author_page_type ?? ""} slug={post.author_page_slug} className="shrink-0">
            <Avatar className="h-9 w-9 sm:h-10 sm:w-10">
              {post.author_avatar && <SmartAvatarImage src={post.author_avatar} />}
              <AvatarFallback className="bg-muted text-xs text-muted-foreground">{initial}</AvatarFallback>
            </Avatar>
          </OrgLink>
        ) : authorProfilePath ? (
          <Link {...authorProfilePath} className="shrink-0">
            <Avatar className="h-9 w-9 sm:h-10 sm:w-10">
              {post.author_avatar && <SmartAvatarImage src={post.author_avatar} />}
              <AvatarFallback className="bg-muted text-xs text-muted-foreground">{initial}</AvatarFallback>
            </Avatar>
          </Link>
        ) : (
          <Avatar className="h-9 w-9 shrink-0 sm:h-10 sm:w-10">
            {post.author_avatar && <SmartAvatarImage src={post.author_avatar} />}
            <AvatarFallback className="bg-muted text-xs text-muted-foreground">{initial}</AvatarFallback>
          </Avatar>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
            {post.author_page_slug ? (
              <OrgLink type={post.author_page_type ?? ""} slug={post.author_page_slug} className="truncate hover:text-[#d4580a]">{authorName}</OrgLink>
            ) : authorProfilePath ? (
              <Link {...authorProfilePath} className="truncate hover:text-[#d4580a]">{authorName}</Link>
            ) : (
              <span className="truncate">{authorName}</span>
            )}
            {post.is_founder && (
              <span title="Founding Member" className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                <Star className="h-2.5 w-2.5" strokeWidth={2} /> Founding Member
              </span>
            )}
            {isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-md bg-yellow-400 px-1.5 py-0.5 text-[10px] font-bold text-yellow-900">★ Featured</span>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground sm:text-xs">
            {post.neighborhood_name || post.neighborhood || "Baltimore"} · {timeAgo(post.created_at)}
          </div>
        </div>
        <FollowButton userId={post.user_id} currentUserId={currentUserId} compact className="mr-1 shrink-0" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="z-[120]">
            {isMine && (
              <DropdownMenuItem asChild>
                <Link to="/edit-post/$id" params={{ id: post.id }}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </Link>
              </DropdownMenuItem>
            )}
            {isMine && onDelete && (
              <DropdownMenuItem
                className="text-destructive"
                onSelect={() => {
                  if (window.confirm("Delete this post? This can't be undone.")) onDelete(post.id);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            )}
            {!isMine && (
              <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                <Flag className="mr-2 h-4 w-4" /> Report
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      {current && (
        <div className="relative order-2 mt-2 w-full overflow-hidden rounded-xl px-0">
          {current.kind === "image" ? (
            <Link
              to="/posts/$postId"
              params={{ postId: post.id }}
              className="block w-full overflow-hidden focus:outline-none"
            >
              <Img
                src={current.url}
                alt=""
                className="max-h-[520px] w-full cursor-pointer bg-muted object-contain"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            </Link>
          ) : (
            <PosterVideo
              key={current.url}
              src={current.url}
              poster={videoPoster}
              videoClassName="w-full max-h-[520px] bg-black"
            />
          )}
          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); prevMedia(); }}
                aria-label="Previous"
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); nextMedia(); }}
                aria-label="Next"
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-black/40 px-2 py-1">
                {mediaList.map((_, i) => (
                  <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === mediaIdx ? "bg-white" : "bg-white/50"}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {isRepost && (
        <div className="order-3">
          <RepostEmbed postId={post.repost_of_post_id} eventId={post.repost_of_event_id} />
        </div>
      )}
      {post.link_url && (
        <a
          href={post.link_url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="order-3 mx-3 my-2 block rounded-xl border border-border bg-muted/40 p-3 transition hover:border-[#d4580a] sm:mx-5"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            <LinkIcon className="h-3 w-3" /> {safeHost(post.link_url)}
          </div>
          <div className="mt-1 text-sm font-semibold text-foreground break-words">{post.link_title || post.link_url}</div>
          {post.link_description && <div className="mt-0.5 text-xs text-muted-foreground break-words">{post.link_description}</div>}
        </a>
      )}
      {post.content && (
        (mediaList.length === 0 && !post.link_url && !(post.post_type === "text" && post.bg_color)) ? (
          <div
            role="link"
            tabIndex={0}
            onClick={() => navigate({ to: "/posts/$postId", params: { postId: post.id } })}
            onKeyDown={(e) => { if (e.key === "Enter") navigate({ to: "/posts/$postId", params: { postId: post.id } }); }}
            className="order-3 mx-3 my-2 flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-muted p-6 sm:mx-5 sm:p-10"
          >
            <div className={`max-h-full overflow-y-auto text-center font-medium leading-relaxed whitespace-pre-wrap break-words text-foreground ${post.content.length > 400 ? "text-sm" : post.content.length > 160 ? "text-base sm:text-lg" : "text-xl sm:text-2xl"}`}>
              <MentionText text={post.content} />
            </div>
          </div>
        ) : (post.post_type === "text" && post.bg_color) ? (
          <div
            role="link"
            tabIndex={0}
            onClick={() => navigate({ to: "/posts/$postId", params: { postId: post.id } })}
            onKeyDown={(e) => { if (e.key === "Enter") navigate({ to: "/posts/$postId", params: { postId: post.id } }); }}
            className={`order-3 mx-3 my-2 flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl p-5 text-center font-medium whitespace-pre-wrap break-words sm:mx-5 ${
              post.font_size === "sm" ? "text-sm" :
              post.font_size === "lg" ? "text-2xl" :
              post.font_size === "xl" ? "text-3xl" :
              "text-lg"
            }`}
            style={{ background: post.bg_color, color: post.text_color || "#fff" }}
          >
            <MentionText text={post.content} />
          </div>
        ) : (
          <div
            role="link"
            tabIndex={0}
            onClick={() => navigate({ to: "/posts/$postId", params: { postId: post.id } })}
            onKeyDown={(e) => { if (e.key === "Enter") navigate({ to: "/posts/$postId", params: { postId: post.id } }); }}
            className="order-3 block cursor-pointer px-4 py-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground hover:bg-hover/30 sm:px-6 sm:py-3"
          >
            <MentionText text={post.content} />
          </div>
        )
      )}
      {post.tag && (
        <div className="order-3 px-4 pb-1.5 sm:px-6">
          <span className="inline-flex items-center rounded-full bg-[#d4580a]/10 px-2 py-0.5 text-[10px] font-semibold text-[#d4580a]">
            #{post.tag}
          </span>
        </div>
      )}
      {post.music_url && (
        <div className="order-3 px-4 pb-2.5 sm:px-6">
          {/\/storage\/v1\//.test(post.music_url) ? (
            <SmartAudio src={post.music_url} controls preload="metadata" className="w-full" onClick={(e) => e.stopPropagation()} />
          ) : (
          <a
            href={post.music_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs text-neutral-700 hover:border-orange-300"
          >
            🎵 Listen
          </a>
          )}
        </div>
      )}
      <footer className="order-5 flex items-center gap-4 px-4 py-2.5 text-sm text-muted-foreground sm:gap-6 sm:px-6 sm:py-3">
        {(
          <>
            <div className="flex items-center gap-1.5">
              <button onClick={toggleLike} className={`flex items-center transition ${liked ? "text-[#d4580a]" : "hover:text-foreground"}`} aria-label={liked ? "Unlike" : "Like"}>
                <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
              </button>
              {likes > 0 ? (
                <Facepile userIds={likerIds} total={likes} onClick={() => setLikesOpen(true)} label="See who liked this" />
              ) : (
                <span className="text-xs">0</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button onClick={doRepost} disabled={reposting} className={`flex items-center transition disabled:opacity-50 ${reposted ? "text-[#d4580a]" : "hover:text-foreground"}`} aria-label={reposted ? "Remove repost" : "Repost to your page"} title={reposted ? "Remove repost" : "Repost to your page"} aria-pressed={reposted}>
                <Repeat2 className="h-4 w-4" />
              </button>
              {repostCount > 0 ? (
                <Facepile userIds={reposterIds} total={repostCount} onClick={() => setRepostsOpen(true)} label="See who reposted this" />
              ) : (
                <span className="text-xs">0</span>
              )}
            </div>

            <button onClick={openComments} className="flex items-center gap-1.5 transition hover:text-foreground">
              <MessageCircle className="h-4 w-4" /> {commentCount}
            </button>
          </>
        )}
        <button onClick={share} className="flex items-center gap-1.5 transition hover:text-foreground" aria-label="Share in app" title="Share in app">
          <Send className="h-4 w-4 -rotate-45" />
        </button>
        <button onClick={sendExternal} className="flex items-center gap-1.5 transition hover:text-foreground" aria-label="Share outside the app" title="Share outside the app">
          <Share2 className="h-4 w-4" />
        </button>
        <button onClick={toggleSave} className={`ml-auto flex items-center transition ${saved ? "text-[#d4580a]" : "hover:text-foreground"}`} aria-label={saved ? "Unsave" : "Save"} title={saved ? "Unsave" : "Save"}>
          <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </button>
        {isAdmin && (
          <button onClick={toggleFeatured} disabled={featuring} className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${isFeatured ? "border-yellow-500 bg-yellow-100 text-yellow-800" : "border-border hover:border-yellow-500 hover:text-yellow-700"}`} title={isFeatured ? "Unfeature" : "Feature"}>
            <Star className={`h-3.5 w-3.5 ${isFeatured ? "fill-yellow-500" : ""}`} /> {isFeatured ? "Featured" : "Feature"}
          </button>
        )}
      </footer>
      {lightbox && post.image_url && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white p-4"
        >
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setLightbox(false); }}
            className="absolute right-4 top-4 rounded-full bg-neutral-900/10 p-2 text-neutral-900 hover:bg-neutral-900/20"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <Img
            src={post.image_url}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[95vh] max-w-[95vw] object-contain"
          />
        </div>
      )}
      {commentsOpen && (
        <div role="dialog" aria-modal="true" onClick={() => setCommentsOpen(false)} className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
              <h3 className="text-sm font-semibold">Comments</h3>
              <button onClick={() => setCommentsOpen(false)} className="rounded p-1 text-neutral-500 hover:bg-hover"><X className="h-4 w-4" /></button>
            </div>
            <div className="max-h-[50vh] space-y-3 overflow-y-auto py-3">
              {comments.length === 0 ? (
                <p className="text-sm text-neutral-500">No comments yet. Be the first.</p>
              ) : comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2 text-sm">
                  <Avatar className="h-7 w-7 shrink-0">
                    {c.author_avatar && <SmartAvatarImage src={c.author_avatar} />}
                    <AvatarFallback className="bg-neutral-200 text-[10px] font-semibold text-neutral-600">
                      {(c.author_name || "S").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <span className="font-semibold">{c.author_name}</span>{" "}
                    <MentionText text={c.body} className="text-neutral-700" />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-neutral-100 pt-2">
              <MentionField
                value={newComment}
                onChange={setNewComment}
                onKeyDown={(e) => { if (e.key === "Enter") void submitComment(); }}
                placeholder="Add a comment..."
                className="w-full rounded-full border border-neutral-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
              <Button size="sm" onClick={submitComment} disabled={!newComment.trim()}>Post</Button>
            </div>
          </div>
        </div>
      )}
      <LikesListDialog open={likesOpen} onOpenChange={setLikesOpen} targetId={post.id} kind="post" />
      <LikesListDialog open={repostsOpen} onOpenChange={setRepostsOpen} targetId={originalPostId} kind="repost-post" />
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} contentType="post" contentId={post.id} />
      <ShareToUsersDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        url={postUrl}
        title={post.content?.slice(0, 120) || "A post on Planet Baltimore"}
        preview={{
          type: "post",
          id: post.id,
          url: postUrl,
          title: post.content?.slice(0, 120) || null,
          excerpt: null,
          image: post.image_url || null,
          author: post.author_name || null,
        }}
      />
    </article>
  );
}
function safeHost(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}
