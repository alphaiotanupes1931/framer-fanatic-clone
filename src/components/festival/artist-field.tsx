import { useEffect, useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { X, Loader2 } from "lucide-react";
import { addFestivalArtist, festivalArtistPath, festivalArtists, type FestivalArtist } from "@/lib/festival-artists";
import { mentionQuery, vendorBusinessSearch } from "@/lib/festival-vendor";
import { titleCase } from "@/lib/utils";

export function FestivalArtistLinks({ value, className = "" }: { value: string; className?: string }) {
  const artists = festivalArtists(value);
  if (!artists.length) return null;
  return <div className={`relative z-20 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm ${className}`}>
    {artists.map((artist) => <Link key={`${artist.kind}:${artist.id}`} to={festivalArtistPath(artist)} className="font-semibold underline underline-offset-2" onClick={(event) => event.stopPropagation()}>{artist.name}</Link>)}
  </div>;
}

export function ArtistField({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [results, setResults] = useState<FestivalArtist[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const query = mentionQuery(text);
  const selected = festivalArtists(value);
  useEffect(() => {
    setResults([]);
    setActive(0);
    if (query === null) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setError(false);
    const timer = setTimeout(async () => {
      try {
        let pages = supabase.from("organizations").select("id,name,slug").eq("type", "artist").eq("is_public", true).eq("hidden_from_showcase", false).order("name").limit(12);
        if (query) pages = pages.or(vendorBusinessSearch(query));
        const [profiles, organizations] = await Promise.all([
          supabase.rpc("public_artists", { lim: 24, search: query, sort_by: "newest" }), pages,
        ]);
        if (cancelled) return;
        if (profiles.error || organizations.error) throw new Error("Artist lookup failed");
        const needle = query.toLowerCase();
        const matches: FestivalArtist[] = [
          ...(profiles.data ?? []).filter((profile) => profile.username && [profile.display_name, profile.username].some((v) => v?.toLowerCase().includes(needle))).map((profile) => ({ id: profile.id, kind: "profile" as const, name: profile.display_name || profile.username || "", handle: profile.username || "" })),
          ...(organizations.data ?? []).map((page) => ({ id: page.id, kind: "page" as const, name: page.name, handle: page.slug })),
        ];
        setResults(festivalArtists(JSON.stringify(matches)));
      } catch { if (!cancelled) setError(true); }
      finally { if (!cancelled) setLoading(false); }
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);
  const available = results.filter((artist) => !selected.some((item) => item.id === artist.id && item.kind === artist.kind));
  const choose = (artist: FestivalArtist) => { onChange(addFestivalArtist(value, artist)); setText(""); };
  return <div className="space-y-2">
    <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">{label}</label>
    <div className="flex flex-wrap gap-2">{selected.map((artist) => <div key={`${artist.kind}:${artist.id}`} className="flex items-center gap-1 text-sm text-foreground">
      <span>{artist.name}</span><Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${artist.name}`} onClick={() => onChange(JSON.stringify(selected.filter((item) => item.id !== artist.id || item.kind !== artist.kind)))}><X /></Button>
    </div>)}</div>
    <Input id={id} role="combobox" aria-autocomplete="list" aria-expanded={query !== null} aria-controls={`${id}-results`} aria-activedescendant={query !== null && available[active] ? `${id}-option-${active}` : undefined} value={text} placeholder="@Artist name" onChange={(event) => setText(event.target.value)} onKeyDown={(event) => {
      if (query === null) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setText(""); }
      if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => Math.min(index + 1, Math.max(0, available.length - 1))); }
      if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(0, index - 1)); }
      const artist = available[active];
      if (event.key === "Enter" && artist) { event.preventDefault(); choose(artist); }
    }} />
    {query !== null && <div id={`${id}-results`} role="listbox" aria-label="Artists" className="max-h-56 overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground">
      {loading ? <p className="flex items-center gap-2 p-3 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Loading artists…</p> : error ? <p className="p-3 text-sm text-destructive">Artists could not load. Try typing again.</p> : available.length === 0 ? <p className="p-3 text-sm text-muted-foreground">No matching artists.</p> : available.map((artist, index) => <Button type="button" key={`${artist.kind}:${artist.id}`} id={`${id}-option-${index}`} role="option" aria-selected={active === index} variant="ghost" className={`h-auto w-full justify-start whitespace-normal text-left ${active === index ? "ring-1 ring-ring" : ""}`} onClick={() => choose(artist)}><span><span className="block font-semibold">{titleCase(artist.name)}</span><span className="block text-xs text-muted-foreground">@{artist.handle} · {artist.kind === "page" ? "Artist page" : "Artist profile"}</span></span></Button>)}
    </div>}
  </div>;
}