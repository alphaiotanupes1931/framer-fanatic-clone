import { orgPath } from "./org-paths";
import { titleCase } from "./utils";

export type FestivalArtist = { id: string; kind: "profile" | "page"; name: string; handle: string };

// Keep list metadata string-valued so both existing festival editors round-trip it.
export function festivalArtists(value: string): FestivalArtist[] {
  try {
    const parsed: unknown = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    const result: FestivalArtist[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      if (typeof row['id'] !== "string" || !row['id'] || typeof row['name'] !== "string" || !row['name'].trim() || typeof row['handle'] !== "string" || !/^[a-z0-9_.-]+$/i.test(row['handle']) || (row['kind'] !== "profile" && row['kind'] !== "page")) continue;
      if (result.some((artist) => artist.id === row['id'] && artist.kind === row['kind'])) continue;
      result.push({ id: row['id'], kind: row['kind'], name: titleCase(row['name']), handle: row['handle'] });
    }
    return result;
  } catch { return []; }
}

export function festivalArtistPath(artist: FestivalArtist): string {
  return artist.kind === "page" ? orgPath("artist", artist.handle) : `/${artist.handle}`;
}

export function addFestivalArtist(value: string, artist: FestivalArtist): string {
  return JSON.stringify(festivalArtists(JSON.stringify([...festivalArtists(value), artist])));
}