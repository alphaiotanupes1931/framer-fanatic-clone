import { useEffect, useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SmartAvatarImage } from "@/components/shared/smart-img";
import { supabase } from "@/integrations/supabase/client";
import { X, Loader2 } from "lucide-react";
import { addFestivalArtist, festivalArtistPath, festivalArtists, type FestivalArtist } from "@/lib/festival-artists";
import { mentionQuery, vendorBusinessSearch } from "@/lib/festival-vendor";
import { titleCase } from "@/lib/utils";

// Refresh legacy tags too, which did not store a picture or a page type.
function useParticipants(value: string) {
  const selected = festivalArtists(value);
  const profiles = selected.filter((item) => item.kind === "profile").map((item) => item.id).sort();
  const pages = selected.filter((item) => item.kind === "page").map((item) => item.id).sort();
  const { data } = useQuery({
    queryKey: ["festival-participant-profiles", profiles, pages],
    enabled: selected.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const [people, organizations] = await Promise.all([
        profiles.length ? supabase.rpc("public_profiles_by_ids", { _ids: profiles }) : Promise.resolve({ data: [] }),
        pages.length ? supabase.from("organizations").select("id,name,slug,type,avatar_url").in("id", pages).eq("is_public", true).eq("hidden_from_showcase", false) : Promise.resolve({ data: [] }),
      ]);
      return [
        ...(people.data ?? []).filter((person) => person.username).map((person) => ({ id: person.id, kind: "profile" as const, name: person.display_name || person.username || "", handle: person.username || "", avatar_url: person.avatar_url || "" })),
        ...(organizations.data ?? []).map((page) => ({ id: page.id, kind: "page" as const, name: page.name, handle: page.slug, avatar_url: page.avatar_url || "", pageType: page.type })),
      ];
    },
  });
  return selected.map((item) => {
    const current = data?.find((person) => person.kind === item.kind && person.id === item.id);
    return current ? { ...item, ...current, name: titleCase(current.name) } : item;
  });
}

function ParticipantAvatar({ participant }: { participant: FestivalArtist }) {
  return <Avatar className="h-8 w-8">
    <SmartAvatarImage src={participant.avatar_url} alt="" className="object-cover" />
    <AvatarFallback className="text-xs text-foreground">{participant.name.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("")}</AvatarFallback>
  </Avatar>;
}

export function FestivalArtistLinks({ value, className = "", expanded = false }: { value: string; className?: string; expanded?: boolean }) {
  const participants = useParticipants(value);
  if (!participants.length) return null;
  return <div className={`relative z-20 mt-3 flex flex-wrap gap-2 text-sm ${expanded ? "" : "max-h-28 overflow-y-auto"} ${className}`}>
    {participants.map((person) => <Link key={`${person.kind}:${person.id}`} to={festivalArtistPath(person)} className="inline-flex max-w-full items-center gap-2 rounded-full border border-current/20 py-1 pl-1 pr-3 font-semibold" onClick={(event) => event.stopPropagation()}>
      <ParticipantAvatar participant={person} /><span className={`min-w-0 ${expanded ? "break-words py-1" : "truncate"}`}>{person.name}</span>
    </Link>)}
  </div>;
}

export function FestivalParticipants({ value }: { value: string }) {
  if (!festivalArtists(value).length) return null;
  return <section aria-label="Participants" className="border-t border-border pt-4">
    <h2 className="text-sm font-semibold text-foreground">Participants</h2>
    <FestivalArtistLinks value={value} className="text-foreground" expanded />
  </section>;
}

export function ArtistField({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [results, setResults] = useState<FestivalArtist[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const query = mentionQuery(text);
  const selected = useParticipants(value);
  useEffect(() => {
    setResults([]);
    setActive(0);
    if (query === null) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setError(false);
    const timer = setTimeout(async () => {
      try {
        let pages = supabase.from("organizations").select("id,name,slug,type,avatar_url").eq("is_public", true).eq("hidden_from_showcase", false).order("name").limit(24);
        if (query) pages = pages.or(vendorBusinessSearch(query));
        const [profiles, organizations] = await Promise.all([
          supabase.rpc("search_creators", { lim: 100, q: query }), pages,
        ]);
        if (cancelled) return;
        if (profiles.error || organizations.error) throw new Error("Participant lookup failed");
        const needle = query.toLowerCase();
        const matches: FestivalArtist[] = [
          ...(profiles.data ?? []).filter((profile) => profile.username && [profile.display_name, profile.username].some((v) => v?.toLowerCase().includes(needle))).map((profile) => ({ id: profile.id, kind: "profile" as const, name: profile.display_name || profile.username || "", handle: profile.username || "", avatar_url: profile.avatar_url || "" })),
          ...(organizations.data ?? []).map((page) => ({ id: page.id, kind: "page" as const, name: page.name, handle: page.slug, avatar_url: page.avatar_url || "", pageType: page.type })),
        ];
        setResults(festivalArtists(JSON.stringify(matches)));
      } catch { if (!cancelled) setError(true); }
      finally { if (!cancelled) setLoading(false); }
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);
  const available = results.filter((person) => !selected.some((item) => item.id === person.id && item.kind === person.kind));
  const choose = (person: FestivalArtist) => { onChange(addFestivalArtist(value, person)); setText(""); };
  return <div className="space-y-2">
    <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">{label}</label>
    {selected.length > 0 && <div className="flex flex-wrap gap-2">{selected.map((person) => <div key={`${person.kind}:${person.id}`} className="flex max-w-full items-center gap-2 rounded-full border border-border py-1 pl-1 pr-1 text-sm text-foreground">
      <ParticipantAvatar participant={person} />
      <Link to={festivalArtistPath(person)} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate font-medium">{person.name}</Link>
      <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full" aria-label={`Remove ${person.name}`} onClick={() => onChange(JSON.stringify(selected.filter((item) => item.id !== person.id || item.kind !== person.kind)))}><X className="h-4 w-4" /></Button>
    </div>)}</div>}
    <Input id={id} role="combobox" aria-autocomplete="list" aria-expanded={query !== null} aria-controls={`${id}-results`} aria-activedescendant={query !== null && available[active] ? `${id}-option-${active}` : undefined} value={text} placeholder="@Name or partner page" onChange={(event) => setText(event.target.value)} onKeyDown={(event) => {
      if (query === null) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setText(""); }
      if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => Math.min(index + 1, Math.max(0, available.length - 1))); }
      if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => Math.max(0, index - 1)); }
      const person = available[active];
      if (event.key === "Enter" && person) { event.preventDefault(); choose(person); }
    }} />
    <p className="text-xs text-muted-foreground">Type @ to find a person or partner page. Add as many participants as you like.</p>
    {query !== null && <div id={`${id}-results`} role="listbox" aria-label="Participants" className="max-h-56 overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground">
      {loading ? <p className="flex items-center gap-2 p-3 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Loading participants…</p> : error ? <p className="p-3 text-sm text-destructive">Participants could not load. Try typing again.</p> : available.length === 0 ? <p className="p-3 text-sm text-muted-foreground">No matching participants.</p> : available.map((person, index) => <Button type="button" key={`${person.kind}:${person.id}`} id={`${id}-option-${index}`} role="option" aria-selected={active === index} variant="ghost" className={`h-auto min-h-12 w-full justify-start gap-3 rounded-xl whitespace-normal text-left ${active === index ? "ring-1 ring-ring" : ""}`} onClick={() => choose(person)}>
        <ParticipantAvatar participant={person} />
        <span className="min-w-0"><span className="block truncate font-semibold">{person.name}</span><span className="block truncate text-xs text-muted-foreground">@{person.handle} · {person.kind === "page" ? `${titleCase((person.pageType ?? "artist").replace(/_/g, " "))} page` : "Personal profile"}</span></span>
      </Button>)}
    </div>}
  </div>;
}
