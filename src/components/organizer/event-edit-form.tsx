import { DateTimePicker } from "@/components/shared/date-time-picker";
import { useQueryClient } from "@tanstack/react-query";
import { activationPrograms } from "@/lib/event-programs";
import { EventProgramEditor } from "@/components/event-programs";
import { eventPrograms, type EventProgram } from "@/lib/event-programs";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { useCurrentProfile } from "@/components/app-layout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CreditCard, Info, Loader2, Video as VideoIcon, X } from "lucide-react";
import { refreshConnectStatus } from "@/lib/stripe.functions";
import { useEventImageUrl } from "@/components/event-image";
import { compressImage } from "@/lib/image-compress";
import { SmartVideo } from "@/components/shared/smart-img";
import { RichTextEditor } from "@/components/rich-text-editor";
import { ImagePickerField } from "@/components/festival/festival-editing";
import { Switch } from "@/components/ui/switch";
import { hasCapacityErrors, parseLimit, validateCapacityFields, type CapacityErrors } from "@/lib/capacity-limits";

type Neighborhood = { id: string; name: string };

const CATEGORIES = ["community", "music", "art", "food", "wellness", "family", "nightlife", "sports", "education", "other"];

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}


export function EventEditForm({ eventId, onSaved, onCancel }: { eventId: string; onSaved?: () => void; onCancel?: () => void }) {
  const me = useCurrentProfile();
  const queryClient = useQueryClient();
  const activationRef = useRef<{ parentId: string; section: "performers" | "experiences" | "schedule" } | null>(null);
  const navigate = useNavigate({ from: "/organizer-studio" });
  const videoRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [capErrors, setCapErrors] = useState<CapacityErrors>({});
  const [checkingStripe, setCheckingStripe] = useState(false);
  const [stripeBlocked, setStripeBlocked] = useState(false);
  const refreshStripeFn = useServerFn(refreshConnectStatus);
  const origStartsRef = useRef<string>("");

  const [form, setForm] = useState({
    image_url: "",
    video_url: "",
    title: "",
    description: "",
    starts_at: "",
    ends_at: "",
    venue_name: "",
    address: "",
    neighborhood: "",
    category: "community",
    ticketing: "rsvp" as "rsvp" | "paid",
    price: "",
    capacity: "",
    per_person: "",
    show_tickets_remaining: false,
    programs: [] as EventProgram[],
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("neighborhoods").select("id,name").order("name");
      setNeighborhoods((data ?? []) as Neighborhood[]);
    })();
  }, []);

  useEffect(() => {
    if (!me) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase.from("events").select("*").eq("id", eventId).maybeSingle();
      if (error || !data) {
        toast.error("Event not found");
        navigate({ to: "/calendar" });
        return;
      }
      const e = data as Record<string, unknown>;
      if (e.user_id !== me.id) {
        toast.error("You can only edit your own events");
        navigate({ to: "/events/$eventId", params: { eventId } });
        return;
      }
      let programs = eventPrograms(e.programs);
      activationRef.current = null;
      if (typeof e.parent_festival_id === "string" && (e.festival_activation_section === "performers" || e.festival_activation_section === "experiences" || e.festival_activation_section === "schedule")) {
        const section = e.festival_activation_section;
        const { data: details, error: detailsError } = await supabase.from("festival_details").select("performers,experiences,schedule").eq("event_id", e.parent_festival_id).single();
        if (detailsError) { toast.error("Could not load festival activations. Please try again."); return; }
        activationRef.current = { parentId: e.parent_festival_id, section };
        programs = activationPrograms(details, eventId, section);
      }
      const priceCents = (e.price_cents as number | null) ?? 0;
      origStartsRef.current = toLocalInput(e.starts_at as string | null);
      setForm({
        image_url: (e.image_url as string | null) ?? "",
        video_url: (e.video_url as string | null) ?? "",
        title: (e.title as string | null) ?? "",
        description: (e.description as string | null) ?? "",
        starts_at: toLocalInput(e.starts_at as string | null),
        ends_at: toLocalInput(e.ends_at as string | null),
        venue_name: (e.venue_name as string | null) ?? "",
        address: (e.address as string | null) ?? "",
        neighborhood: (e.neighborhood as string | null) ?? "",
        category: (e.category as string | null) ?? "community",
        ticketing: priceCents > 0 ? "paid" : "rsvp",
        price: priceCents > 0 ? (priceCents / 100).toFixed(2) : "",
        capacity: e.capacity != null ? String(e.capacity) : "",
        per_person: e.max_tickets_per_buyer != null ? String(e.max_tickets_per_buyer) : "",
        show_tickets_remaining: e.show_tickets_remaining === true,
        programs,
      });
      setLoading(false);
    })();
  }, [me, eventId, navigate]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const onPickVideo = async (file: File) => {
    file = await compressImage(file);
    if (!me) return;
    if (file.size > 200 * 1024 * 1024) { toast.error("Video must be under 200MB"); return; }
    setUploadingVideo(true);
    try {
      const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
      const path = `${me.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("event-images").upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      set("video_url", path);
      toast.success("Video uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploadingVideo(false);
    }
  };

  const canSubmit = form.title.trim().length > 0 && form.starts_at.length > 0;

  const submit = async () => {
    if (!me) { toast.error("Please sign in"); return; }
    if (!canSubmit) { toast.error("Title and start date are required"); return; }
    // Rescheduling into the past is not allowed. An event that already started
    // may keep its original date so other details can still be edited.
    const startsDate = new Date(form.starts_at);
    if (Number.isNaN(startsDate.getTime())) { toast.error("Pick a valid start date and time"); return; }
    const dateChanged = form.starts_at !== origStartsRef.current;
    if (dateChanged && startsDate.getTime() < Date.now() - 60000) {
      toast.error("Start date and time cannot be in the past");
      return;
    }
    if (form.ends_at) {
      const endsDate = new Date(form.ends_at);
      if (Number.isNaN(endsDate.getTime()) || endsDate.getTime() <= startsDate.getTime()) {
        toast.error("End time must be after the start time");
        return;
      }
    }

    const limitErrors = validateCapacityFields(form.capacity, form.per_person);
    setCapErrors(limitErrors);
    if (hasCapacityErrors(limitErrors)) {
      toast.error("Please fix the ticket limits before you save this event.");
      return;
    }

    // Paid tickets require a connected Stripe payout account. Verify live so a
    // stale profile flag cannot be used to bypass this check.
    const gatePriceCents = form.ticketing === "paid" ? Math.max(0, Math.round(parseFloat(form.price || "0") * 100)) : 0;
    if (gatePriceCents > 0) {
      setStripeBlocked(false);
      if (!me.stripe_charges_enabled) {
        setCheckingStripe(true);
        try {
          const res = (await refreshStripeFn()) as { chargesEnabled?: boolean } | null;
          if (!res?.chargesEnabled) {
            setCheckingStripe(false);
            setStripeBlocked(true);
            toast.error("Connect your Stripe account to sell tickets.");
            return;
          }
        } catch {
          setCheckingStripe(false);
          setStripeBlocked(true);
          toast.error("We could not verify your Stripe account. Please try again.");
          return;
        }
        setCheckingStripe(false);
      }
    }

    setSaving(true);
    const savingToast = toast.loading("Saving your event…");
    try {
      const starts = new Date(form.starts_at).toISOString();
      const ends = form.ends_at ? new Date(form.ends_at).toISOString() : null;
      const priceCents = form.ticketing === "paid" ? Math.max(0, Math.round(parseFloat(form.price || "0") * 100)) : 0;
      const capacity = parseLimit(form.capacity);
      const maxPerBuyer = parseLimit(form.per_person);

      const { data: updated, error } = await supabase.from("events").update({
        title: form.title.trim(),
        description: form.description.trim() || null,
        image_url: form.image_url || null,
        video_url: form.video_url || null,
        starts_at: starts,
        ends_at: ends,
        venue_name: form.venue_name.trim() || null,
        address: form.address.trim() || null,
        location: form.venue_name.trim() || form.address.trim() || null,
        neighborhood: form.neighborhood || null,
        category: form.category || null,
        price_cents: priceCents,
        capacity,
        max_tickets_per_buyer: maxPerBuyer,
        show_tickets_remaining: form.show_tickets_remaining,
        programs: form.programs,
      }).eq("id", eventId).select("id").single();

      if (error || !updated) {
        toast.error(`We could not save your event. ${error?.message || "No event was updated."}`, {
          description: "Your changes are still on screen, so you can fix the issue and save again.",
        });
        return;
      }
      const activation = activationRef.current;
      if (activation) {
        const { data: details, error: readError } = await supabase.from("festival_details").select("performers,experiences,schedule").eq("event_id", activation.parentId).single();
        if (readError) throw readError;
        const items = details[activation.section];
        if (!Array.isArray(items) || !items.some((item) => item && typeof item === "object" && !Array.isArray(item) && item["registration_id"] === eventId)) throw new Error("The festival event could not be found. Your activations have not been saved.");
        const next = items.map((item) => item && typeof item === "object" && !Array.isArray(item) && item["registration_id"] === eventId ? { ...item, programs: JSON.stringify(form.programs) } : item);
        const { error: saveError } = await supabase.from("festival_details").update(activation.section === "performers" ? { performers: next } : activation.section === "experiences" ? { experiences: next } : { schedule: next }).eq("event_id", activation.parentId).select("event_id").single();
        if (saveError) throw saveError;
      }
      void queryClient.invalidateQueries({ queryKey: ["event-programs", eventId] });
      toast.dismiss(savingToast);
      toast.success("Event updated");
      if (onSaved) onSaved();
      else navigate({ to: "/events/$eventId", params: { eventId } });
    } catch (e) {
      toast.error(`We could not save your event. ${e instanceof Error ? e.message : "Please try again."}`);
    } finally {
      toast.dismiss(savingToast);
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24"><Loader2 className="w-6 h-6 animate-spin text-neutral-400" /></div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => (onCancel ? onCancel() : navigate({ to: "/events/$eventId", params: { eventId } }))} className="rounded-full px-3 py-2 text-sm font-semibold text-neutral-500 hover:text-[#d4580a]">
            Cancel
          </button>
          <h1 className="text-xl font-bold">Edit Event</h1>
          <button
            onClick={submit}
            disabled={!canSubmit || saving || checkingStripe}
            className="rounded-full px-5 py-2 text-sm font-semibold disabled:bg-neutral-200 disabled:text-neutral-500 bg-[#d4580a] text-white hover:brightness-110 disabled:cursor-not-allowed"
          >
            {checkingStripe ? "Checking Stripe…" : saving ? "Saving…" : "Save"}
          </button>
        </div>

        <div className="mb-8">
          <ImagePickerField label="Event photo or flyer" value={form.image_url} onChange={(v) => set("image_url", v)} aspect={16 / 9} />
        </div>

        <div className="mb-8">
          <label className="block text-sm font-semibold mb-2">Exhibition Video <span className="ml-2 text-xs font-normal text-neutral-400">(optional)</span></label>
          <VideoField value={form.video_url} uploading={uploadingVideo} onPick={onPickVideo} onClear={() => set("video_url", "")} inputRef={videoRef} />
        </div>

        <div className="space-y-6">
          <Field label="Exhibition Title" required>
            <input className={inputCls} value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={140} />
          </Field>

          <Field label="Description" optional>
            <RichTextEditor value={form.description} onChange={(v) => set("description", v)} placeholder="Tell people about your event..." minHeight={140} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start Date & Time" required>
              <DateTimePicker label="Start Date & Time" kind="datetime" value={form.starts_at} onChange={(value) => set("starts_at", value)}  />
            </Field>
            <Field label="End Date & Time" optional>
              <DateTimePicker label="End Date & Time" kind="datetime" value={form.ends_at} onChange={(value) => set("ends_at", value)} min={form.starts_at || undefined} />
            </Field>
          </div>

          <Field label="Venue Name" optional>
            <input className={inputCls} value={form.venue_name} onChange={(e) => set("venue_name", e.target.value)} maxLength={140} />
          </Field>

          <Field label="Address" optional>
            <input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} maxLength={240} />
          </Field>

          <Field label="Neighborhood" optional>
            <select className={inputCls} value={form.neighborhood} onChange={(e) => set("neighborhood", e.target.value)}>
              <option value="">Select neighborhood...</option>
              {neighborhoods.map((n) => <option key={n.id} value={n.name}>{n.name}</option>)}
            </select>
          </Field>

          <Field label="Category" required>
            <select className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>

          <EventProgramEditor value={form.programs} onChange={(v) => set("programs", v)} />

          <Field label="Ticketing Mode" required>
            <select className={inputCls} value={form.ticketing} onChange={(e) => { set("ticketing", e.target.value as "rsvp" | "paid"); setStripeBlocked(false); }}>
              <option value="rsvp">RSVP Only</option>
              <option value="paid">Paid Tickets</option>
            </select>
          </Field>

          {form.ticketing === "paid" && (
            <Field label="Ticket Price (USD you net)" required>
              <input type="number" step="0.01" min="0" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} />
            </Field>
          )}

          {stripeBlocked && form.ticketing === "paid" && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">You will need to set up a Stripe account to sell tickets.</p>
              <button
                type="button"
                onClick={() => navigate({ to: "/organizer-studio", search: { tab: "stripe" } })}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
              >
                <CreditCard className="w-3.5 h-3.5" /> Click here to set up your account
              </button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Capacity" optional error={capErrors.capacity} hint="Total tickets this event can sell before it shows Sold out. Leave blank for unlimited.">
              <input
                type="number" min="1" step="1"
                className={capErrors.capacity ? inputErrCls : inputCls}
                placeholder="Leave blank for unlimited"
                value={form.capacity}
                onChange={(e) => { set("capacity", e.target.value); setCapErrors(validateCapacityFields(e.target.value, form.per_person)); }}
              />
            </Field>
            <Field label="Order limit" optional error={capErrors.per_person} hint="Max number of tickets one guest can buy in one order. Leave blank for no limit.">
              <input
                type="number" min="1" step="1"
                className={capErrors.per_person ? inputErrCls : inputCls}
                placeholder="No limit"
                value={form.per_person}
                onChange={(e) => { set("per_person", e.target.value); setCapErrors(validateCapacityFields(form.capacity, e.target.value)); }}
              />
            </Field>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4">
            <div>
              <div className="text-sm font-semibold text-neutral-900">Show tickets remaining</div>
              <p className="mt-1 text-xs text-neutral-500">Let guests see the exact number of tickets left for this event.</p>
            </div>
            <Switch
              checked={form.show_tickets_remaining}
              onCheckedChange={(checked) => set("show_tickets_remaining", checked)}
              aria-label="Show tickets remaining"
            />
          </div>
        </div>

        <div className="h-12" />
      </div>
    </div>
  );
}

const inputErrCls = "w-full rounded-lg border border-red-500 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-300";
const inputCls = "w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm focus:border-[#d4580a] focus:outline-none focus:ring-1 focus:ring-[#d4580a]/30";

function Field({ label, children, required, optional, hint, error }: { label: string; children: React.ReactNode; required?: boolean; optional?: boolean; hint?: string; error?: string }) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-2">
        {label}
        {required && <span className="ml-1 text-[#d4580a]">*</span>}
        {optional && <span className="ml-2 text-xs font-normal text-neutral-400">(optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-[11px] font-medium text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1 flex items-center gap-1 text-[11px] font-normal text-neutral-500"><Info className="h-3 w-3 shrink-0" />{hint}</p>
      )}
    </div>
  );
}

function VideoField({
  value, uploading, onPick, onClear, inputRef,
}: {
  value: string; uploading: boolean; onPick: (f: File) => void; onClear: () => void; inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const url = useEventImageUrl(value || null);
  if (value) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {url ? (
          <SmartVideo src={url} controls className="w-full aspect-video bg-white" />
        ) : (
          <div className="w-full aspect-video grid place-items-center text-xs text-white/70">Loading preview…</div>
        )}
        <button type="button" onClick={onClear} className="absolute top-2 right-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-white" aria-label="Remove video">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="w-full rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50 hover:border-[#d4580a]/40 hover:bg-[#d4580a]/[0.03] flex flex-col items-center justify-center text-neutral-500 py-8"
    >
      {uploading ? (
        <><Loader2 className="w-6 h-6 animate-spin mb-2" /><span className="text-sm">Uploading…</span></>
      ) : (
        <><VideoIcon className="w-7 h-7 mb-2" /><span className="text-sm font-medium">Add event video</span><span className="text-xs text-neutral-400 mt-0.5">Up to 200MB</span></>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ""; }}
      />
    </button>
  );
}