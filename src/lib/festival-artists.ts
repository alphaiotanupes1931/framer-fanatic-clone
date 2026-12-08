import { orgPath } from "./org-paths";
import { titleCase } from "./utils";

export type FestivalArtist = { id: string; kind: "profile" | "page"; name: string; handle: string; avatar_url?: string; pageType?: string };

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
      result.push({ id: row['id'], kind: row['kind'], name: titleCase(row['name']), handle: row['handle'],
        ...(typeof row['avatar_url'] === "string" && row['avatar_url'] ? { avatar_url: row['avatar_url'] } : {}),
        ...(typeof row['pageType'] === "string" && row['pageType'] ? { pageType: row['pageType'] } : {}),
      });
    }
    return result;
  } catch { return []; }
}

export function festivalArtistPath(artist: FestivalArtist): string {
  return artist.kind === "page" ? orgPath(artist.pageType ?? "artist", artist.handle) : `/${artist.handle}`;
}

export function addFestivalArtist(value: string, artist: FestivalArtist): string {
  return JSON.stringify(festivalArtists(JSON.stringify([...festivalArtists(value), artist])));
}

/** Read only the activation's own tags, never another item with the same name. */
export function activationParticipants(details: unknown, eventId: string, section: string): string {
  if (!details || typeof details !== "object" || !["performers", "experiences", "schedule"].includes(section)) return "";
  const items: unknown = (details as Record<string, unknown>)[section];
  if (!Array.isArray(items)) return "";
  const item: unknown = items.find((value: unknown) => value && typeof value === "object" && (value as Record<string, unknown>)['registration_id'] === eventId);
  if (!item || typeof item !== "object") return "";
  const artists = (item as Record<string, unknown>)['artists'];
  return typeof artists === "string" ? artists : "";
}