import { supabase } from "@/integrations/supabase/client";

/**
 * Generic microtask/frame batcher for feed cards so mounting N cards fires
 * one batched `.in(...)` query instead of N point queries.
 */
export function createKeyBatcher<V>(
  runBatch: (keys: string[]) => Promise<Map<string, V>>,
  fallback: () => V,
  delayMs = 16,
  // Values only coalesce reads for cards mounted together; later mounts
  // refetch so writes made on other pages are never shown stale.
  ttlMs = 5_000,
) {
  const cache = new Map<string, V>();
  const stamps = new Map<string, number>();
  const fresh = (key: string) => cache.has(key) && Date.now() - (stamps.get(key) ?? 0) < ttlMs;
  const inflight = new Map<string, Promise<V>>();
  let pending = new Map<string, Array<(v: V) => void>>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = async () => {
    timer = null;
    const batch = pending;
    pending = new Map();
    const keys = Array.from(batch.keys());
    if (keys.length === 0) return;
    try {
      const results = await runBatch(keys);
      for (const [key, resolvers] of batch) {
        const value = results.has(key) ? (results.get(key) as V) : fallback();
        cache.set(key, value);
        stamps.set(key, Date.now());
        inflight.delete(key);
        for (const resolve of resolvers) resolve(value);
      }
    } catch {
      for (const [key, resolvers] of batch) {
        inflight.delete(key);
        for (const resolve of resolvers) resolve(fallback());
      }
    }
  };

  return {
    get(key: string): Promise<V> {
      if (fresh(key)) return Promise.resolve(cache.get(key) as V);
      const existing = inflight.get(key);
      if (existing) return existing;
      const promise = new Promise<V>((resolve) => {
        const list = pending.get(key) ?? [];
        list.push(resolve);
        pending.set(key, list);
        if (!timer) {
          timer = setTimeout(() => void flush(), delayMs);
        }
      });
      inflight.set(key, promise);
      return promise;
    },
    peek(key: string): V | undefined {
      return fresh(key) ? cache.get(key) : undefined;
    },
    set(key: string, value: V) {
      cache.set(key, value);
      stamps.set(key, Date.now());
    },
    invalidate(key: string) {
      cache.delete(key);
    },
    clear() {
      cache.clear();
      inflight.clear();
    },
  };
}

export type EngagementSummary = { userIds: string[]; count: number };
export type PublicProfileSummary = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

const postLikesBatcher = createKeyBatcher<EngagementSummary>(
  async (postIds) => {
    const { data } = await supabase
      .from("post_likes")
      .select("post_id, user_id")
      .in("post_id", postIds);
    const map = new Map<string, EngagementSummary>();
    for (const id of postIds) map.set(id, { userIds: [], count: 0 });
    for (const row of (data ?? []) as Array<{ post_id: string; user_id: string }>) {
      const entry = map.get(row.post_id);
      if (!entry) continue;
      entry.count += 1;
      if (entry.userIds.length < 3 && !entry.userIds.includes(row.user_id)) {
        entry.userIds.push(row.user_id);
      }
    }
    return map;
  },
  () => ({ userIds: [], count: 0 }),
);

const postRepostsBatcher = createKeyBatcher<EngagementSummary>(
  async (originalPostIds) => {
    const { data } = await supabase
      .from("posts")
      .select("repost_of_post_id, user_id")
      .in("repost_of_post_id", originalPostIds)
      .eq("is_deleted", false);
    const map = new Map<string, EngagementSummary>();
    for (const id of originalPostIds) map.set(id, { userIds: [], count: 0 });
    for (const row of (data ?? []) as Array<{ repost_of_post_id: string | null; user_id: string }>) {
      if (!row.repost_of_post_id) continue;
      const entry = map.get(row.repost_of_post_id);
      if (!entry) continue;
      entry.count += 1;
      if (entry.userIds.length < 3 && !entry.userIds.includes(row.user_id)) {
        entry.userIds.push(row.user_id);
      }
    }
    return map;
  },
  () => ({ userIds: [], count: 0 }),
);

const publicProfileBatcher = createKeyBatcher<PublicProfileSummary | null>(
  async (ids) => {
    const { data } = await supabase.rpc("public_profiles_by_ids", { _ids: ids });
    const map = new Map<string, PublicProfileSummary | null>();
    for (const id of ids) map.set(id, null);
    for (const row of (data ?? []) as PublicProfileSummary[]) {
      map.set(row.id, row);
    }
    return map;
  },
  () => null,
);

// User-scoped batchers reset cleanly when the active user changes.
let scopedUserId: string | null = null;

function ensureScopedUser(userId: string) {
  if (scopedUserId !== userId) {
    scopedUserId = userId;
    myPostRepostBatcher.clear();
    myEventRepostBatcher.clear();
    eventSavedBatcher.clear();
    storyReactionBatcher.clear();
  }
}

const myPostRepostBatcher = createKeyBatcher<boolean>(
  async (postIds) => {
    const uid = scopedUserId;
    const map = new Map<string, boolean>();
    for (const id of postIds) map.set(id, false);
    if (!uid) return map;
    const { data } = await supabase
      .from("posts")
      .select("repost_of_post_id")
      .eq("user_id", uid)
      .eq("is_deleted", false)
      .in("repost_of_post_id", postIds);
    for (const row of (data ?? []) as Array<{ repost_of_post_id: string | null }>) {
      if (row.repost_of_post_id) map.set(row.repost_of_post_id, true);
    }
    return map;
  },
  () => false,
);

const myEventRepostBatcher = createKeyBatcher<boolean>(
  async (eventIds) => {
    const uid = scopedUserId;
    const map = new Map<string, boolean>();
    for (const id of eventIds) map.set(id, false);
    if (!uid) return map;
    const { data } = await supabase
      .from("posts")
      .select("repost_of_event_id")
      .eq("user_id", uid)
      .eq("is_deleted", false)
      .in("repost_of_event_id", eventIds);
    for (const row of (data ?? []) as Array<{ repost_of_event_id: string | null }>) {
      if (row.repost_of_event_id) map.set(row.repost_of_event_id, true);
    }
    return map;
  },
  () => false,
);

const eventSavedBatcher = createKeyBatcher<boolean>(
  async (eventIds) => {
    const uid = scopedUserId;
    const map = new Map<string, boolean>();
    for (const id of eventIds) map.set(id, false);
    if (!uid) return map;
    const { data } = await supabase
      .from("event_saves")
      .select("event_id")
      .eq("user_id", uid)
      .in("event_id", eventIds);
    for (const row of (data ?? []) as Array<{ event_id: string }>) {
      map.set(row.event_id, true);
    }
    return map;
  },
  () => false,
);

type StoryReaction = { liked: boolean; saved: boolean };
const storyReactionBatcher = createKeyBatcher<StoryReaction>(
  async (storyIds) => {
    const uid = scopedUserId;
    const map = new Map<string, StoryReaction>();
    for (const id of storyIds) map.set(id, { liked: false, saved: false });
    if (!uid) return map;
    const [likeRes, saveRes] = await Promise.all([
      supabase.from("story_likes").select("story_id").eq("user_id", uid).in("story_id", storyIds),
      supabase.from("story_saves").select("story_id").eq("user_id", uid).in("story_id", storyIds),
    ]);
    for (const row of (likeRes.data ?? []) as Array<{ story_id: string }>) {
      const cur = map.get(row.story_id);
      if (cur) cur.liked = true;
    }
    for (const row of (saveRes.data ?? []) as Array<{ story_id: string }>) {
      const cur = map.get(row.story_id);
      if (cur) cur.saved = true;
    }
    return map;
  },
  () => ({ liked: false, saved: false }),
);

export function loadPostLikes(postId: string): Promise<EngagementSummary> {
  return postLikesBatcher.get(postId);
}

export function loadPostReposts(originalPostId: string): Promise<EngagementSummary> {
  return postRepostsBatcher.get(originalPostId);
}

export function invalidatePostEngagement(postId: string, originalPostId?: string) {
  postLikesBatcher.invalidate(postId);
  postRepostsBatcher.invalidate(originalPostId ?? postId);
}

export async function loadPublicProfiles(ids: string[]): Promise<PublicProfileSummary[]> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length === 0) return [];
  const rows = await Promise.all(unique.map((id) => publicProfileBatcher.get(id)));
  return rows.filter((p): p is PublicProfileSummary => p !== null);
}

export function loadMyRepostStatus(
  userId: string,
  target: { postId?: string | null; eventId?: string | null },
): Promise<boolean> {
  ensureScopedUser(userId);
  if (target.eventId) return myEventRepostBatcher.get(target.eventId);
  if (target.postId) return myPostRepostBatcher.get(target.postId);
  return Promise.resolve(false);
}

export function setCachedMyRepostStatus(
  userId: string,
  target: { postId?: string | null; eventId?: string | null },
  reposted: boolean,
) {
  ensureScopedUser(userId);
  if (target.eventId) myEventRepostBatcher.set(target.eventId, reposted);
  else if (target.postId) myPostRepostBatcher.set(target.postId, reposted);
}

export function loadEventSaved(userId: string, eventId: string): Promise<boolean> {
  ensureScopedUser(userId);
  return eventSavedBatcher.get(eventId);
}

export function setCachedEventSaved(userId: string, eventId: string, saved: boolean) {
  ensureScopedUser(userId);
  eventSavedBatcher.set(eventId, saved);
}

export function loadStoryReaction(userId: string, storyId: string): Promise<StoryReaction> {
  ensureScopedUser(userId);
  return storyReactionBatcher.get(storyId);
}

export function setCachedStoryReaction(userId: string, storyId: string, patch: Partial<StoryReaction>) {
  ensureScopedUser(userId);
  const prev = storyReactionBatcher.peek(storyId) ?? { liked: false, saved: false };
  storyReactionBatcher.set(storyId, { ...prev, ...patch });
}