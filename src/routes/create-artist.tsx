import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppLayout, useCurrentProfile } from "@/components/app-layout";
import { HeroBanner } from "@/components/shared/hero-banner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Label } from "@/components/ui/label";
import { ImageUpload } from "@/components/shared/image-upload";
import { Loader2, Camera } from "lucide-react";
import { toast } from "sonner";
import { Img } from "@/components/shared/smart-img";
import { STORED_URL_TTL, compressAvatar } from "@/lib/image-compress";
import { setMyProfileKind } from "@/lib/profile-kind";
import { orgSlug } from "@/lib/org-paths";
import { NeighborhoodSelect } from "@/components/shared/neighborhood-select";
import { useNeighborhoodNames } from "@/hooks/use-neighborhood-names";
import { neighborhoodError } from "@/lib/neighborhood-required";
import { validateArtistRequiredFields, type ArtistRequiredField, type ArtistRequiredFieldErrors } from "@/lib/create-artist-validation";

export const Route = createFileRoute("/create-artist")({
  component: CreateArtistPage,
  head: () => ({
    meta: [
      { title: "Create Artist Profile - Planet Baltimore" },
      { name: "description", content: "Set up your artist profile on Planet Baltimore." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

const CATEGORIES = ["Music", "DJ", "Podcast", "Visual Art", "Photography", "Video", "Literary", "Fashion", "Mixed Media", "Performance", "Other"];

function CreateArtistPage() {
  const me = useCurrentProfile();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    display_name: "",
    category: "Music",
    subcategory: "",
    neighborhood: "",
    bio: "",
    website: "",
    avatar_url: "",
    banner_url: "",
  });
  const neighborhoods = useNeighborhoodNames();
  const [fieldErrors, setFieldErrors] = useState<ArtistRequiredFieldErrors>({});
  const set = <K extends keyof typeof form>(k: K, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (k === "neighborhood" || k === "avatar_url" || k === "banner_url") {
      const field = k as ArtistRequiredField;
      setFieldErrors((errors) => {
        if (!errors[field]) return errors;
        const next = { ...errors };
        delete next[field];
        return next;
      });
    }
  };

  const uploadAvatar = async (file: File) => {
    file = await compressAvatar(file);
    if (!me) { toast.error("Please sign in"); return; }
    if (file.size > 25 * 1024 * 1024) { toast.error("Image is too large (max 25MB)"); return; }
    setUploading(true);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${me.id}/avatar-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type || "image/jpeg", cacheControl: "3600" });
      if (error) throw error;
      const { data, error: signErr } = await supabase.storage.from("avatars").createSignedUrl(path, STORED_URL_TTL);
      if (signErr || !data) throw signErr || new Error("Could not sign URL");
      set("avatar_url", data.signedUrl);
      toast.success("Photo uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (me) {
      setForm((f) => ({
        ...f,
        neighborhood: f.neighborhood || me.neighborhood || "",
      }));
    }
  }, [me]);

  const canSubmit = form.display_name.trim().length > 1;

  const submit = async () => {
    if (!me) { toast.error("Please sign in"); return; }
    if (!canSubmit) { toast.error("Artist name is required"); return; }
    const errors = validateArtistRequiredFields(form);
    // Only a neighborhood picked from the shared list counts as selected.
    const missingHood = neighborhoodError("artist", form.neighborhood, neighborhoods);
    if (missingHood) errors.neighborhood = missingHood;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    try {
      // Artist pages are standalone organization pages. They must NOT change
      // the owner's personal (resident/visitor) profile in any way.
      const slug = orgSlug(form.display_name);
      const { data, error } = await supabase.from("organizations").insert({
        owner_id: me.id,
        type: "artist",
        subtype: form.category,
        subcategory: form.subcategory.trim() || null,
        name: form.display_name.trim(),
        slug,
        neighborhood: form.neighborhood.trim() || null,
        bio: form.bio.trim() || null,
        website: form.website.trim() || null,
        avatar_url: form.avatar_url.trim() || null,
        banner_url: form.banner_url.trim() || null,
      }).select("slug").single();
      if (error) throw error;
      toast.success("Artist page created");
      navigate({ to: "/o/$slug", params: { slug: data.slug } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6">
        <HeroBanner title="Create Artist Page" subtitle="Set up a new artist page. You can create as many as you like." />
                <div className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Artist name<span className="text-orange"> *</span></Label>
            <Input value={form.display_name} onChange={(e) => set("display_name", e.target.value)} maxLength={80} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Category</Label>
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Subcategory</Label>
              <Input value={form.subcategory} onChange={(e) => set("subcategory", e.target.value)} maxLength={40} placeholder="e.g. Jazz, Spoken Word, Muralist" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="artist-neighborhood" className="text-sm font-medium">Neighborhood<span className="text-orange"> *</span></Label>
              <NeighborhoodSelect id="artist-neighborhood" value={form.neighborhood} onChange={(v) => set("neighborhood", v)} options={neighborhoods} error={fieldErrors.neighborhood ?? null} />
            </div>
          </div>
          {form.subcategory.trim() && (
            <p className="-mt-2 text-xs text-muted-foreground">Your page will show: {form.category} / {form.subcategory.trim()}</p>
          )}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Bio</Label>
            <RichTextEditor value={form.bio} onChange={(v) => set("bio", v)} placeholder="Tell people about yourself and your work..." minHeight={120} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Website</Label>
            <Input value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" maxLength={200} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Page photo<span className="text-orange"> *</span></Label>
            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100">
                {form.avatar_url ? (
                  <Img src={form.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-neutral-400"><Camera className="h-6 w-6" /></div>
                )}
              </div>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  aria-invalid={!!fieldErrors.avatar_url}
                  aria-describedby={fieldErrors.avatar_url ? "artist-photo-error" : undefined}
                >
                  {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {form.avatar_url ? "Change photo" : "Upload photo"}
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.heic,.heif"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadAvatar(f); e.target.value = ""; }}
                />
                <p className="mt-1 text-xs text-neutral-500">PNG or JPG, up to 10MB.</p>
              </div>
            </div>
            {fieldErrors.avatar_url && <p id="artist-photo-error" role="alert" className="text-xs text-destructive">{fieldErrors.avatar_url}</p>}
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Banner image<span className="text-orange"> *</span></Label>
            <div aria-invalid={!!fieldErrors.banner_url} aria-describedby={fieldErrors.banner_url ? "artist-banner-error" : undefined}>
              <ImageUpload value={form.banner_url} onChange={(v) => set("banner_url", v)} label="Upload banner image" bucket="avatars" aspect={3} />
            </div>
            {fieldErrors.banner_url && <p id="artist-banner-error" role="alert" className="text-xs text-destructive">{fieldErrors.banner_url}</p>}
          </div>
          <div className="flex justify-end">
            <Button onClick={submit} disabled={!canSubmit || saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Artist Page
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}