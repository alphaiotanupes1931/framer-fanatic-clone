import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/app-layout";
import { useAuthState } from "@/components/public-preview";
import { HeroBanner } from "@/components/shared/hero-banner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FileText, MessageCircle, Heart, Gift, Mail } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SmartAvatarImage } from "@/components/shared/smart-img";
import { pageHead } from "@/lib/seo";
import { useCachedFetch } from "@/hooks/use-cached-fetch";

export const Route = createFileRoute("/leaderboard")({
  component: LeaderboardPage,
  head: () => pageHead({ path: "/leaderboard", title: "Baltimore 100 | Planet Baltimore", description: "The 100 most active creators and residents on Planet Baltimore right now." }),
});

type Row = {
  id: string; display_name: string | null; username: string | null; avatar_url: string | null;
  posts: number; comments: number; likes: number; referrals: number; points: number;
};

const REFERRAL_TIERS = [
  { level: "T1", points: 5, label: "Direct invite", description: "You get 5 points for every friend who joins." },
  { level: "T2", points: 3, label: "Their invite", description: "When your friends invite others, you earn 3 points." },
  { level: "T3", points: 1, label: "Extended chain", description: "When their friends invite more people, you still get 1 point." },
];

function LeaderboardPage() {
  const auth = useAuthState();
  // Previously this ran three queries per profile (300+ round trips). Now it
  // pulls the raw rows once and aggregates in memory, and the result is cached
  // so revisiting the tab is instant.
  const { data: cachedRows } = useCachedFetch<Row[]>(
    auth.signedIn ? "leaderboard:top100:v2" : "leaderboard:anon",
    async () => {
      if (!auth.signedIn) return [];
      const [{ data: profs }, { data: postRows }, { data: refRows }, { data: storyRows }] = await Promise.all([
        (supabase as any).from("profiles_public").select("id, display_name, username, avatar_url").limit(2000),
        supabase.from("posts").select("user_id, likes_count, comments_count").limit(5000),
        supabase.from("profiles").select("id, referred_by").not("referred_by", "is", null).limit(5000),
        // Published stories count exactly like posts (5 points each, plus their likes and comments).
        supabase.from("stories").select("user_id, likes_count, comments_count").eq("status", "published").limit(5000),
      ]);
      const stats = new Map<string, { posts: number; likes: number; comments: number }>();
      for (const r of [...((postRows || []) as any[]), ...((storyRows || []) as any[])]) {
        const s = stats.get(r.user_id) || { posts: 0, likes: 0, comments: 0 };
        s.posts += 1;
        s.likes += r.likes_count || 0;
        s.comments += r.comments_count || 0;
        stats.set(r.user_id, s);
      }
      // Referral points run three levels deep: 5 for a direct invite, 3 for
      // the people they invite, 1 for the level after that.
      const children = new Map<string, string[]>();
      const parentOf = new Map<string, string>();
      for (const r of (refRows || []) as any[]) {
        if (!r.referred_by || !r.id) continue;
        parentOf.set(r.id, r.referred_by);
        children.set(r.referred_by, [...(children.get(r.referred_by) || []), r.id]);
      }
      const refs = new Map<string, number>();
      const refPoints = new Map<string, number>();
      for (const [parent, kids] of children) {
        refs.set(parent, kids.length);
      }
      for (const [parent] of children) {
        let level = [parent];
        let points = 0;
        for (const weight of [5, 3, 1]) {
          const next = level.flatMap((id) => children.get(id) || []);
          points += next.length * weight;
          level = next;
          if (level.length === 0) break;
        }
        refPoints.set(parent, points);
      }
      // Ainsley's main profile is excluded from Baltimore 100 (owner request).
      const results: Row[] = ((profs || []) as any[]).filter((p) => p.username !== "ainsleyburrows").map((p) => {
        const s = stats.get(p.id) || { posts: 0, likes: 0, comments: 0 };
        const referrals = refs.get(p.id) || 0;
        return {
          ...p,
          posts: s.posts,
          comments: s.comments,
          likes: s.likes,
          referrals,
          points: s.posts * 5 + s.comments * 2 + s.likes + (refPoints.get(p.id) || 0),
        };
      });
      results.sort((a, b) => b.points - a.points);
      // Ranked by activity points, highest first. Ties fall back to name order.
      results.sort((a, b) =>
        b.points - a.points ||
        (a.display_name || a.username || "").localeCompare(b.display_name || b.username || "", undefined, { sensitivity: "base" }),
      );
      return results.slice(0, 100);
    },
  );
  const rows = cachedRows ?? [];

  if (auth.loading) return null;
  if (!auth.signedIn) {
    if (typeof window !== "undefined") {
      try { sessionStorage.setItem("pb_post_auth_redirect", "/leaderboard"); } catch { /* ignore */ }
      window.location.replace("/auth");
    }
    return null;
  }

  return (
    <AppLayout>
      <HeroBanner title="Baltimore 100" subtitle="Top 100 people who keep Planet Baltimore moving." />
      <div className="h-6" />
      <Tabs defaultValue="leaderboard" className="space-y-4">
        <TabsList className="grid w-full max-w-sm grid-cols-2">
          <TabsTrigger value="leaderboard">leaderboard</TabsTrigger>
          <TabsTrigger value="how-it-works">how it works</TabsTrigger>
        </TabsList>

        <TabsContent value="how-it-works" className="mt-0 space-y-4">
          <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-neutral-200 bg-white px-6 py-4 text-sm text-neutral-600">
            <span className="flex items-center gap-2 transition-colors hover:text-orange-600"><FileText className="h-4 w-4" /> <b>5 pts</b> / post or story</span>
            <span className="flex items-center gap-2 transition-colors hover:text-orange-600"><MessageCircle className="h-4 w-4" /> <b>2 pts</b> / comment</span>
            <span className="flex items-center gap-2 transition-colors hover:text-orange-600"><Heart className="h-4 w-4" /> <b>1 pt</b> / like received</span>
            <span className="flex items-center gap-2 transition-colors hover:text-orange-600"><Gift className="h-4 w-4" /> <b>5 pts</b> / referral</span>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-neutral-800"><Mail className="h-4 w-4" /> Email referrals</div>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Invite friends by email or share your referral link. You earn points when people join through your link and when your invite chain grows.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {REFERRAL_TIERS.map((tier) => (
                <div key={tier.level} className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="text-xs font-bold uppercase tracking-wide text-orange-600">{tier.level} · +{tier.points} pts</div>
                  <div className="mt-1 text-sm font-bold text-neutral-800">{tier.label}</div>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">{tier.description}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-0 space-y-4">
          {rows.length === 0 && <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-neutral-500">No activity yet.</div>}

          {rows.map((r, i) => {
            const content = (
              <>
                <div className="w-10 text-lg font-bold text-neutral-400">{i + 1}</div>
                <Avatar className="h-12 w-12">
                  {r.avatar_url && <SmartAvatarImage src={r.avatar_url} />}
                  <AvatarFallback className="bg-orange-100 text-orange-700">{(r.display_name || r.username || "U")[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{r.display_name || r.username || "Anonymous"}</div>
                  <div className="mt-0.5 flex gap-3 text-xs text-neutral-500">
                    <span className="flex items-center gap-1.5 transition-colors hover:text-orange-600"><FileText className="h-4 w-4" /> {r.posts}</span>
                    <span className="flex items-center gap-1.5 transition-colors hover:text-orange-600"><MessageCircle className="h-4 w-4" /> {r.comments}</span>
                    <span className="flex items-center gap-1.5 transition-colors hover:text-orange-600"><Heart className="h-4 w-4" /> {r.likes}</span>
                    <span className="flex items-center gap-1.5 transition-colors hover:text-orange-600"><Gift className="h-4 w-4" /> {r.referrals}</span>
                  </div>
                </div>
                <div className="text-lg font-bold text-orange-600">{r.points} <span className="text-sm font-normal text-neutral-400">pts</span></div>
              </>
            );
            const className = "flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white px-5 py-4 transition hover:border-orange-300 hover:shadow-sm";
            return r.username ? (
              <Link key={r.id} to="/$username" params={{ username: r.username }} className={className}>{content}</Link>
            ) : (
              <div key={r.id} className={className}>{content}</div>
            );
          })}
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}

// AnonLeaderboard removed. Unauthenticated users are redirected to /auth.