import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Img } from "@/components/shared/smart-img";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, X } from "lucide-react";
import { linkVendorBusiness, mentionQuery, unlinkVendorBusiness, type VendorBusiness } from "@/lib/festival-vendor";

export function VendorBusinessField({ form, onChange }: {
  form: Record<string, string>; onChange: (form: Record<string, string>) => void;
}) {
  const id = useId();
  const query = mentionQuery(form['name'] || "");
  const [results, setResults] = useState<VendorBusiness[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    setResults([]);
    setActive(0);
    const timer = setTimeout(async () => {
      let request = supabase.from("organizations")
        .select("id,name,slug,subtype,avatar_url,tagline,bio")
        .eq("type", "business").eq("is_public", true).eq("hidden_from_showcase", false)
        .order("name").limit(12);
      if (query) request = request.ilike("name", `%${query.replace(/[%_\\]/g, "")}%`);
      const { data, error: fetchError } = await request;
      if (cancelled) return;
      setResults(data ?? []);
      setError(!!fetchError);
      setLoading(false);
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);
  const select = (business: VendorBusiness) => {
    const avatar = business.avatar_url;
    const qualified = avatar && !avatar.startsWith("http") && !avatar.startsWith("/")
      ? supabase.storage.from("avatars").getPublicUrl(avatar).data.publicUrl : avatar;
    onChange(linkVendorBusiness(form, { ...business, avatar_url: qualified }));
    setDismissed(true);
  };
  const expanded = query !== null && !dismissed;
  return <div className="space-y-2">
    <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">Name</label>
    <Input id={id} role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={`${id}-results`}
      aria-activedescendant={expanded && results[active] ? `${id}-option-${active}` : undefined}
      value={form['name'] || ""} placeholder="@Business or vendor name"
      onChange={(event) => { setDismissed(false); onChange(unlinkVendorBusiness(form, event.target.value)); }}
      onKeyDown={(event) => {
        if (!expanded) return;
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setDismissed(true); }
        if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => Math.min(index + 1, results.length - 1)); }
        if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(0, index - 1)); }
        if (event.key === "Enter" && results[active]) { event.preventDefault(); select(results[active]); }
      }} />
    {form['organization_id'] && <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span className="truncate">@{form['organization_slug']}</span>
      <Button variant="ghost" size="icon-sm" aria-label="Unlink business" onClick={() => onChange(unlinkVendorBusiness(form, form['name'] || ""))}><X /></Button>
    </div>}
    {expanded && <div id={`${id}-results`} role="listbox" aria-label="Businesses" className="max-h-56 overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground">
      {loading ? <div className="flex items-center gap-2 p-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading businesses…</div>
        : error ? <p className="p-3 text-sm text-destructive">Businesses could not load. Try typing again.</p>
        : results.length === 0 ? <p className="p-3 text-sm text-muted-foreground">No matching businesses.</p>
        : results.map((business, index) => <Button key={business.id} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
          variant="ghost" className={`h-auto w-full justify-start gap-3 whitespace-normal px-3 py-2 text-left ${active === index ? "ring-1 ring-ring" : ""}`}
          onClick={() => select(business)}>
          {business.avatar_url && <Img src={business.avatar_url} bucket="avatars" alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />}
          <span className="min-w-0"><span className="block font-semibold">{business.name}</span><span className="block text-xs text-muted-foreground">@{business.slug}{business.subtype ? ` · ${business.subtype}` : ""}</span></span>
        </Button>)}
    </div>}
  </div>;
}
