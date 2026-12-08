import { describe, expect, it } from "vitest";
import { addFestivalArtist, festivalArtistPath, festivalArtists, type FestivalArtist } from "./festival-artists";

const artist: FestivalArtist = { id: "artist-1", kind: "profile", name: "ainsley burrows", handle: "ainsley" };
describe("festival artist tags", () => {
  it("retains multiple artists after saving and reading the string-valued event metadata", () => {
    const saved = addFestivalArtist(addFestivalArtist("", artist), { id: "page-2", kind: "page", name: "ln fashion", handle: "lnfashion" });
    expect(festivalArtists(JSON.parse(JSON.stringify({ artists: saved })).artists)).toEqual([
      { ...artist, name: "Ainsley Burrows" }, { id: "page-2", kind: "page", name: "Ln Fashion", handle: "lnfashion" },
    ]);
  });
  it("links artist profiles and artist pages to their respective public pages", () => {
    expect(festivalArtistPath(artist)).toBe("/ainsley");
    expect(festivalArtistPath({ ...artist, kind: "page", handle: "ainsleyburrows" })).toBe("/a/ainsleyburrows");
  });
  it("does not duplicate a selected artist", () => {
    expect(festivalArtists(addFestivalArtist(addFestivalArtist("", artist), artist))).toHaveLength(1);
  });
  it("keeps any number of participants and their cover references after a save", () => {
    let saved = "";
    for (let index = 0; index < 120; index++) {
      saved = addFestivalArtist(saved, { ...artist, id: `participant-${index}`, avatar_url: "avatars/person.jpg" });
    }
    const participants = festivalArtists(saved);
    expect(participants).toHaveLength(120);
    expect(participants[119]?.avatar_url).toBe("avatars/person.jpg");
  });
  it("links tagged partners by their page type while preserving old artist links", () => {
    const partner = { ...artist, kind: "page" as const, pageType: "business", handle: "partner" };
    expect(festivalArtistPath(festivalArtists(addFestivalArtist("", partner))[0]!)).toBe("/b/partner");
    expect(festivalArtistPath({ ...partner, pageType: "arts_org" })).toBe("/ao/partner");
    expect(festivalArtistPath({ ...artist, kind: "page" })).toBe("/a/ainsley");
  });
  it("does not turn manually typed text or unsafe URLs into artist hyperlinks", () => {
    expect(festivalArtists("@ainsley")).toEqual([]);
    expect(festivalArtists(JSON.stringify([{ ...artist, handle: "https://example.com" }]))).toEqual([]);
  });
});