"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/rich-text-editor";
import { richHtmlToEmailDocument } from "@/lib/rich-email";
import { EmailQuotaNotice, useEmailQuota } from "@/components/shared/email-quota-notice";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Gift,
  Copy,
  Check,
  Link2,
  Mail,
  Users,
  UserCheck,
  Loader2,
  Crown,
  Send,
  X,
  Upload,
  Trash2,
  RefreshCw,
  ImagePlus,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { compressImage } from "@/lib/image-compress";
import { buildReferralInviteUrl, parseReferralEmails, removeReferralEmails, referralRecipientsKey } from "@/lib/referral-recipients";

export interface ReferralNetworkDialogProps {
  open: boolean;
  onClose: () => void;
  profile?: {
    id?: string;
    username?: string | null;
    display_name?: string | null;
  } | null;
  /** Optional custom dialog title (e.g. when opened from Invite Friends). */
  title?: string;
  /** When the invite comes from a group, association, or org page. */
  group?: { slug: string; name: string };
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

const makeToken = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`)
    .replace(/-/g, "")
    .slice(0, 24);

const TIERS = [
  {
    level: 1,
    points: 5,
    label: "Direct invite",
    description: "You get 5 points for every friend who joins.",
  },
  {
    level: 2,
    points: 3,
    label: "Their invite",
    description: "When your friends invite others, you earn 3 points.",
  },
  {
    level: 3,
    points: 1,
    label: "Extended chain",
    description: "Their friends invite more people, you still get 1 point.",
  },
];


export function ReferralNetworkDialog({
  open,
  onClose,
  profile,
  title,
  group,
}: ReferralNetworkDialogProps) {
  const [loadedProfile, setLoadedProfile] = useState<{
    id?: string;
    username?: string | null;
    display_name?: string | null;
  } | null>(null);
  const resolvedProfile = profile ?? loadedProfile;
  const [tab, setTab] = useState("link");
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const { quota, refresh: refreshQuota } = useEmailQuota(open);
  const [parsedEmails, setParsedEmails] = useState<string[]>([]);
  const updateRecipients = (raw: string, parsed = false) => {
    setEmail(raw);
    setParsedEmails(parsed ? parseReferralEmails(raw) : []);
    if (resolvedProfile?.id) {
      try { localStorage.setItem(referralRecipientsKey(resolvedProfile.id), raw); } catch { /* Storage may be unavailable. */ }
    }
  };

  useEffect(() => {
    if (!open || profile) return;
    let cancelled = false;
    (async () => {
      const { data: rows } = await supabase.rpc("my_profile");
      const row = (rows as unknown as Array<Record<string, any>> | null)?.[0];
      if (!cancelled && row) {
        setLoadedProfile({
          id: row.id,
          username: row.username ?? null,
          display_name: row.display_name ?? null,
        });
      }
    })();
    return () => { cancelled = true; };
  }, [open, profile]);

  useEffect(() => {
    if (!open || !resolvedProfile?.id) return;
    try {
      const saved = localStorage.getItem(referralRecipientsKey(resolvedProfile.id)) ?? "";
      setEmail(saved);
      setParsedEmails(parseReferralEmails(saved));
    } catch { /* Keep the current list when storage is unavailable. */ }
  }, [open, resolvedProfile?.id]);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImage = async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error("Image must be under 15MB"); return; }
    setUploadingImage(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) throw new Error("Please sign in first");
      const small = await compressImage(file, { maxEdge: 1200 }).catch(() => file);
      const ext = small.type === "image/png" ? "png" : small.type === "image/webp" ? "webp" : "jpg";
      const path = `${uid}/invite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("post-media").upload(path, small, { contentType: small.type || "image/jpeg" });
      if (error) throw error;
      // Long-lived link so the picture still loads when friends open the email later.
      const { data: signed, error: sErr } = await supabase.storage.from("post-media").createSignedUrl(path, 60 * 60 * 24 * 365);
      if (sErr || !signed?.signedUrl) throw sErr ?? new Error("Could not prepare the image");
      setImageUrl(signed.signedUrl);
      setImagePreview(URL.createObjectURL(small));
      toast.success("Image added");
    } catch (err: any) {
      toast.error(err.message || "Could not add the image");
    } finally {
      setUploadingImage(false);
    }
  };
  const [stats, setStats] = useState({ total: 0, joined: 0, points: 0, level1: 0, level2: 0, level3: 0 });
  const [invites, setInvites] = useState<any[]>([]);
  const [inviteScope, setInviteScope] = useState<"recent" | "all">("recent");
  const [inviteSearch, setInviteSearch] = useState("");
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [resending, setResending] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  

  const inviteUrl = useMemo(() => {
    return buildReferralInviteUrl(resolvedProfile?.username, undefined, group?.slug);
  }, [resolvedProfile?.username, group?.slug]);

  const defaultMessage = `Hey! I thought you would love Planet Baltimore. Join through my link and we both get points toward perks.`;
  const defaultSubject = `From ${resolvedProfile?.display_name || resolvedProfile?.username || "A friend"}`;
  const [subject, setSubject] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  useEffect(() => {
    if (open) {
      setMessage(defaultMessage);
      setSubject("");
      setImageUrl("");
      setImagePreview("");
      loadStats();
      (async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from("user_ui_prefs")
          .select("referral_email_subject, referral_email_message")
          .eq("user_id", user.id)
          .maybeSingle();
        if (data?.referral_email_subject) setSubject(data.referral_email_subject);
        if (data?.referral_email_message) { setMessage(data.referral_email_message); setEditorKey((k) => k + 1); }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const saveTemplate = async () => {
    setSavingTemplate(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in first");
      const { error } = await supabase.from("user_ui_prefs").upsert(
        { user_id: user.id, referral_email_subject: subject.trim() || null, referral_email_message: message || null, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      toast.success("Email template saved to your profile");
    } catch (err: any) {
      toast.error(err.message || "Could not save the template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const resetTemplate = () => {
    setSubject("");
    setMessage(defaultMessage);
    setEditorKey((k) => k + 1);
  };

  const loadStats = async () => {
    setLoadingInvites(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoadingInvites(false);
      return;
    }
    const fetchAllInvites = async () => {
      const all: any[] = [];
      for (let from = 0; ; from += 1000) {
        const { data } = await supabase
          .from("invites")
          .select("id, email, created_at, clicked_at, accepted_at")
          .eq("invited_by", user.id)
          .order("created_at", { ascending: false })
          .range(from, from + 999);
        all.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return { data: all };
    };
    const [invitesRes, networkRes] = await Promise.all([
      fetchAllInvites(),
      // Counts all three referral levels, so points match the tiers shown above.
      supabase.rpc("referral_network_stats", { _user_id: user.id }),
    ]);
    const inviteRows = invitesRes.data ?? [];
    const net = (Array.isArray(networkRes.data) ? networkRes.data[0] : networkRes.data) as
      | { level1: number; level2: number; level3: number; points: number }
      | null
      | undefined;
    const level1 = net?.level1 ?? 0;
    const level2 = net?.level2 ?? 0;
    const level3 = net?.level3 ?? 0;
    setInvites(inviteRows);
    setStats({
      total: inviteRows.length,
      joined: level1 + level2 + level3,
      points: net?.points ?? level1 * 5,
      level1,
      level2,
      level3,
    });
    setLoadingInvites(false);
  };


  const extractEmails = parseReferralEmails;

  const handleParse = () => {
    const found = extractEmails(email);
    if (found.length === 0) {
      toast.error("No valid emails found");
      return;
    }
    updateRecipients(found.join("\n"), true);
    toast.success(`Found ${found.length} email${found.length === 1 ? "" : "s"}`);
  };

  const handleFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large (max 5MB)");
      return;
    }
    const content = await file.text();
    const found = extractEmails(`${email}\n${content}`);
    if (found.length === 0) {
      toast.error("No emails found in that file");
      return;
    }
    updateRecipients(found.join("\n"), true);
    toast.success(`Found ${found.length} email${found.length === 1 ? "" : "s"}`);
  };


  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      toast.success("Referral link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const deliverInvites = async (emails: string[], opts?: { record?: boolean }) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error("Please sign in first");
    const inviterName =
      resolvedProfile?.display_name || resolvedProfile?.username || "A friend";

    let sent = 0;
    const failures: string[] = [];
    const tokens = new Map<string, string>();
    const sentEmails: string[] = [];
    for (const to of emails) {
      const token = makeToken();
      tokens.set(to, token);
      const trackedUrl = buildReferralInviteUrl(resolvedProfile?.username, token, group?.slug);
      const res = await fetch("/lovable/email/transactional/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          templateName: "referral-invite",
          recipientEmail: to,
          idempotencyKey: `referral-${session.user.id}-${to}-${Date.now()}`,
          templateData: {
            inviterName,
            customSubject: subject.trim() || undefined,
            personalMessageIntro: group ? `${inviterName} invited you to join ${group.name} on Planet Baltimore.` : undefined,
            personalMessageDocument: richHtmlToEmailDocument(message),
            inviteUrl: trackedUrl,
            imageUrl: imageUrl || undefined,
          },
        }),
      });
      if (res.ok) {
        sent += 1;
        sentEmails.push(to);
      } else {
        const body = await res.json().catch(() => ({}));
        if (res.status === 429) { failures.unshift(body.error || "Sending limit reached"); break; }
        failures.push(`${to}: ${body.error || res.statusText}`);
      }
    }

    if (opts?.record && sent > 0) {
      const rows = sentEmails.map((e) => ({
        email: e,
        invited_by: session.user.id,
        invite_url: buildReferralInviteUrl(resolvedProfile?.username, tokens.get(e), group?.slug),
        token: tokens.get(e),
      }));
      const { error } = await supabase.from("invites").insert(rows);
      if (error && !error.message.includes("does not exist")) {
        console.error("invite log failed", error);
      }
    }

    return { sent, failures };
  };

  const handleDeleteInvite = async (invite: any) => {
    const { data, error } = await supabase.from("invites").delete().eq("id", invite.id).select("id");
    if (error || !data?.some((row) => row.id === invite.id)) {
      toast.error("Could not delete invite");
      return;
    }
    setInvites((prev) => prev.filter((i) => i.id !== invite.id));
    setSelected((prev) => prev.filter((id) => id !== invite.id));
    updateRecipients(removeReferralEmails(email, [invite.email]), true);
    toast.success("Invite deleted");
    loadStats();
  };

  const handleResendInvite = async (invite: any) => {
    setResending(invite.id);
    try {
      const { sent, failures } = await deliverInvites([invite.email]);
      if (sent > 0) toast.success(`Invite resent to ${invite.email}`);
      else toast.error(failures[0] || "Could not resend invite");
    } catch (err: any) {
      toast.error(err.message || "Could not resend invite");
    } finally {
      setResending(null);
    }
  };

  // Most recent send = newest invites with no gap over 10 minutes between them.
  const recentSendIds = (() => {
    const ids = new Set<string>();
    let prev: number | null = null;
    for (const i of invites) {
      const t = new Date(i.created_at).getTime();
      if (prev !== null && prev - t > 10 * 60 * 1000) break;
      ids.add(i.id);
      prev = t;
    }
    return ids;
  })();
  const q = inviteSearch.trim().toLowerCase();
  const visibleInvites = invites.filter(
    (i: any) => (inviteScope === "all" || recentSendIds.has(i.id)) && (!q || String(i.email).toLowerCase().includes(q)),
  );
  const allSelected = visibleInvites.length > 0 && selected.length === visibleInvites.length;

  const toggleSelect = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleSelectAll = () =>
    setSelected(allSelected ? [] : visibleInvites.map((i: any) => i.id));

  const handleBulkResend = async () => {
    const rows = invites.filter((i: any) => selected.includes(i.id));
    if (rows.length === 0) return;
    setBulkBusy(true);
    try {
      const { sent, failures } = await deliverInvites(rows.map((r: any) => r.email));
      if (sent > 0) toast.success(`Resent ${sent} invite${sent === 1 ? "" : "s"}`);
      if (failures.length > 0) toast.error(`Could not resend: ${failures[0]}`);
      setSelected([]);
    } catch (err: any) {
      toast.error(err.message || "Could not resend invites");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selected.length === 0) return;
    if (!window.confirm(`Delete ${selected.length} invite${selected.length === 1 ? "" : "s"}?`)) return;
    const ids = [...selected];
    setBulkBusy(true);
    const { data, error } = await supabase.from("invites").delete().in("id", ids).select("id");
    const deletedIds = new Set((data ?? []).map((row) => row.id));
    if (error || deletedIds.size !== ids.length) toast.error("Could not delete some invites");
    if (deletedIds.size > 0) {
      updateRecipients(removeReferralEmails(email, invites.filter((invite) => deletedIds.has(invite.id)).map((invite) => invite.email)), true);
      setInvites((prev) => prev.filter((invite) => !deletedIds.has(invite.id)));
      setSelected((prev) => prev.filter((id) => !deletedIds.has(id)));
      toast.success(`Deleted ${deletedIds.size} invite${deletedIds.size === 1 ? "" : "s"}`);
    }
    setBulkBusy(false);
    loadStats();
  };

  const handleSendInvite = async () => {
    const emails = extractEmails(email);
    if (emails.length === 0) {
      toast.error("Please enter at least one valid email");
      return;
    }
    setSending(true);
    updateRecipients(emails.join("\n"), true);
    try {
      const batch = emails.slice(0, quota.remaining);
      const leftover = emails.slice(batch.length);
      const { sent, failures } = await deliverInvites(batch, { record: true });
      void refreshQuota();
      if (sent > 0) {
        toast.success(`Invite email sent to ${sent} ${sent === 1 ? "person" : "people"}${leftover.length ? `. ${leftover.length} more saved, send them when the timer ends.` : ""}`);
        loadStats();
      }
      if (failures.length > 0) {
        toast.error(`Could not send: ${failures[0]}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Could not send invite");
    } finally {
      setSending(false);
    }
  };

  const handleSendTest = async () => {
    const match = testEmail.match(EMAIL_RE);
    if (!match) {
      toast.error("Enter a valid email to test");
      return;
    }
    setSendingTest(true);
    try {
      const { sent, failures } = await deliverInvites([match[0].toLowerCase()]);
      if (sent > 0) {
        toast.success(`Test email sent to ${match[0]}. Check the inbox (and spam).`);
      } else {
        toast.error(failures[0] || "Test email failed to send");
      }
    } catch (err: any) {
      toast.error(err.message || "Test email failed to send");
    } finally {
      setSendingTest(false);
    }
  };

  const handleClose = () => {
    setTab("link");
    setMessage(defaultMessage);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:w-[min(95vw,720px)] max-w-none max-h-[90vh] overflow-hidden p-0 gap-0">
        <div className="flex max-h-[85vh] min-w-0 flex-col">
          <div className="relative bg-gradient-to-br from-primary to-primary/85 p-4 pr-12 text-primary-foreground sm:p-5 sm:pr-14">
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 rounded-full bg-white/20 p-1.5 text-primary-foreground transition hover:bg-white/30"
            >
              <X className="h-4 w-4" />
            </button>
            <DialogHeader className="pb-1 space-y-0">
              <DialogTitle className="flex items-center gap-2 text-base font-bold text-primary-foreground sm:text-lg">
                <Gift className="h-4 w-4 sm:h-5 sm:w-5" /> {title ?? (group ? `Invite Friends to ${group.name}` : "Your Referral Network")}
              </DialogTitle>
            </DialogHeader>
            <p className="mt-1 text-xs text-primary-foreground/90 sm:text-sm">
              {group
                ? `Invite friends to ${group.name} and earn points at every level of the chain.`
                : "Invite friends and earn points at every level of the chain."}
            </p>
          </div>

          <div className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-5">
          {/* How it works */}
          <div className="mb-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              How it works
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {TIERS.map((tier) => (
                <div
                  key={tier.level}
                  className="relative rounded-lg border border-border bg-card p-2 pt-3 text-center"
                >
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary-foreground">
                    T{tier.level}
                  </div>
                  <div className="text-lg font-bold text-primary sm:text-xl">
                    +{tier.points}
                  </div>
                  <div className="text-[10px] font-semibold text-foreground sm:text-xs">
                    {tier.label}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {tier.level === 1 ? stats.level1 : tier.level === 2 ? stats.level2 : stats.level3} joined
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="mb-4 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-muted/30 p-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground sm:text-xs">
                <Users className="h-3 w-3" /> Invited
              </div>
              <div className="mt-0.5 text-lg font-bold text-foreground sm:text-xl">{stats.total}</div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground sm:text-xs">
                <UserCheck className="h-3 w-3" /> Joined
              </div>
              <div className="mt-0.5 text-lg font-bold text-foreground sm:text-xl">{stats.joined}</div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground sm:text-xs">
                <Crown className="h-3 w-3" /> Points
              </div>
              <div className="mt-0.5 text-lg font-bold text-primary sm:text-xl">{stats.points}</div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="w-full">
              <TabsTrigger value="link" className="flex-1 gap-1.5 text-xs sm:text-sm">
                <Link2 className="h-3.5 w-3.5" /> Share Link
              </TabsTrigger>
              <TabsTrigger value="email" className="flex-1 gap-1.5 text-xs sm:text-sm">
                <Mail className="h-3.5 w-3.5" /> Email
              </TabsTrigger>
            </TabsList>


            <TabsContent value="link" className="mt-3 space-y-3">
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  {group ? `Your referral link for ${group.name}` : "Your personal referral link"}
                </label>
                <div className="flex gap-2">
                  <div className="min-w-0 flex-1 overflow-hidden rounded-md border border-border bg-background px-2 py-2 text-xs text-muted-foreground">
                    <span className="block truncate">{inviteUrl || "..."}</span>
                  </div>
                  <Button
                    onClick={handleCopy}
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5 border-primary text-primary hover:bg-primary/10"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Anyone who signs up through this link counts toward your network.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = `Join me on Planet Baltimore! ${inviteUrl}`;
                    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteUrl)}&quote=${encodeURIComponent(text)}`, "_blank");
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-hover transition sm:text-sm"
                >
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = `Join me on Planet Baltimore! ${inviteUrl}`;
                    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(inviteUrl)}`, "_blank");
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-hover transition sm:text-sm"
                >
                  LinkedIn
                </button>
              </div>
            </TabsContent>

            <TabsContent value="email" className="mt-3 space-y-3">
              <div className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Email addresses
                  </label>
                  <Textarea
                    value={email}
                    aria-label="Email addresses"
                    disabled={sending}
                    onChange={(e) => updateRecipients(e.target.value)}
                    placeholder="Paste a whole list here: friend@example.com, another@example.com..."
                    rows={4}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Paste any list, commas, spaces, or new lines all work. We pull out the valid emails for you.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border p-4 text-center transition hover:border-primary hover:bg-hover/40"
                >
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs font-semibold text-foreground">Upload a CSV or text file</span>
                  <span className="text-[11px] text-muted-foreground">
                    Contacts exported from Gmail, Outlook, or a spreadsheet
                  </span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFile(f);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                />

                {parsedEmails.length > 0 ? (
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <div className="mb-1 text-xs font-semibold text-foreground">
                      {parsedEmails.length} recipient{parsedEmails.length === 1 ? "" : "s"} ready
                    </div>
                    <div className="max-h-24 overflow-y-auto text-[11px] text-muted-foreground">
                      {parsedEmails.map((address) => (
                        <div key={address} className="flex items-center justify-between gap-2 py-0.5">
                          <span className="min-w-0 break-all">{address}</span>
                          <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label={`Remove ${address}`} disabled={sending} onClick={() => updateRecipients(removeReferralEmails(email, [address]), true)}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleParse}
                    disabled={!email.trim()}
                    className="w-full gap-2 border-primary text-primary hover:bg-primary/10"
                  >
                    <Mail className="h-4 w-4" /> Complete upload
                  </Button>
                )}

                <div>
                  <label htmlFor="referral-subject" className="mb-1.5 block text-xs font-semibold text-foreground">
                    Email subject
                  </label>
                  <Input
                    id="referral-subject"
                    value={subject}
                    maxLength={150}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={defaultSubject}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Email message
                  </label>
                  <RichTextEditor
                    key={editorKey}
                    value={message}
                    onChange={setMessage}
                    placeholder="Tell them why they'd love Planet Baltimore..."
                    minHeight={110}
                  />
                  {imagePreview ? (
                    <div className="relative mt-2 inline-block">
                      <img src={imagePreview} alt="Invite image" className="max-h-48 rounded-lg border border-border object-contain" />
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() => { setImageUrl(""); setImagePreview(""); }}
                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}
                  <div className="mt-2">
                    <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={uploadingImage} onClick={() => imageRef.current?.click()}>
                      <ImagePlus className="h-4 w-4" />
                      {uploadingImage ? "Adding image..." : "Add image"}
                    </Button>
                    <input
                      ref={imageRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImage(f);
                        if (imageRef.current) imageRef.current.value = "";
                      }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={resetTemplate}>Reset to default</Button>
                  <Button type="button" variant="outline" size="sm" disabled={savingTemplate} onClick={saveTemplate}>
                    {savingTemplate ? "Saving..." : "Save template"}
                  </Button>
                </div>
                <EmailQuotaNotice quota={quota} />
                <Button
                  onClick={handleSendInvite}
                  disabled={sending || quota.remaining <= 0 || !email.trim()}
                  className="w-full gap-2 bg-primary hover:opacity-90"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {sending
                    ? "Sending..."
                    : parsedEmails.length > 1
                      ? `Send ${parsedEmails.length} invites`
                      : "Send Invite"}
                </Button>

                <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Send a test email
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="you@example.com"
                      type="email"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendTest}
                      disabled={sendingTest || !testEmail.trim()}
                      className="shrink-0 gap-1.5 border-primary text-primary hover:bg-primary/10"
                    >
                      {sendingTest ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Test
                    </Button>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Sends the real invite email to one address without logging it as an invite.
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>


          {/* Recent invites */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {inviteScope === "recent" ? "Most recent send" : "All invites"} ({visibleInvites.length})
              </h3>
              {invites.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  {allSelected ? "Clear selection" : "Select all"}
                </button>
              )}
            </div>
            {invites.length > 0 && (
              <div className="mb-2 flex items-center gap-2">
                <input
                  type="search"
                  value={inviteSearch}
                  onChange={(e) => setInviteSearch(e.target.value)}
                  placeholder="Search by name or email"
                  aria-label="Search invites"
                  className="h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => { setInviteScope((s) => (s === "recent" ? "all" : "recent")); setSelected([]); }}
                  className="h-8 shrink-0 rounded-md border border-border px-2 text-[11px] font-medium text-foreground"
                >
                  {inviteScope === "recent" ? "Show all" : "Most recent send"}
                </button>
              </div>
            )}
            {selected.length > 0 && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
                <span className="text-xs font-medium text-foreground">
                  {selected.length} selected
                </span>
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" disabled={bulkBusy} onClick={handleBulkResend}>
                    {bulkBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                    Resend
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs text-destructive hover:text-destructive" disabled={bulkBusy} onClick={handleBulkDelete}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            )}
            {loadingInvites ? (
              <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
              </div>
            ) : invites.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/20 py-5 text-center">
                <Gift className="mx-auto h-6 w-6 text-muted-foreground/60" />
                <p className="mt-2 text-xs font-medium text-muted-foreground">
                  No invites yet
                </p>
                <p className="text-[11px] text-muted-foreground/70">
                  Start sharing to grow your network.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {visibleInvites.map((invite: any) => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 shrink-0 accent-[hsl(var(--primary))]"
                        checked={selected.includes(invite.id)}
                        onChange={() => toggleSelect(invite.id)}
                        aria-label={`Select ${invite.email}`}
                      />
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Mail className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-foreground">
                          {invite.email}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {new Date(invite.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          invite.accepted_at
                            ? "bg-emerald-100 text-emerald-700"
                            : invite.clicked_at
                              ? "bg-amber-100 text-amber-700"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {invite.accepted_at ? "Joined" : invite.clicked_at ? "Opened link" : "Sent"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        title="Resend invite"
                        disabled={resending === invite.id}
                        onClick={() => handleResendInvite(invite)}
                      >
                        {resending === invite.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        title="Delete invite"
                        onClick={() => handleDeleteInvite(invite)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      </DialogContent>
    </Dialog>
  );
}
