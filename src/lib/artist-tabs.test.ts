import { describe, expect, it } from "vitest";
import { tabsForArtist } from "./artist-tabs";

const categories = [
  "Music",
  "DJ",
  "Video",
  "Podcast",
  "Visual Art",
  "Photography",
  "Mixed Media",
  "Performance",
  "Literary",
  "Fashion",
  "Other",
];

describe("artist Patron tab", () => {
  it.each(categories)("%s artist pages include exactly one Patron tab", (category) => {
    const tabs = tabsForArtist(category, "artist");
    expect(tabs.filter((tab) => tab.key === "patron")).toHaveLength(1);
    expect(tabs.find((tab) => tab.key === "patron")?.label).toBe("Patron");
  });

  it("uses Patron instead of duplicating the old video Support tab", () => {
    const tabs = tabsForArtist("Video", "artist");
    expect(tabs.some((tab) => tab.key === "support")).toBe(false);
    expect(tabs.some((tab) => tab.key === "patron")).toBe(true);
  });
});

describe("artist Stories tab", () => {
  it.each(categories)("%s artist pages include exactly one Stories tab", (category) => {
    const tabs = tabsForArtist(category, "artist");
    expect(tabs.filter((tab) => tab.label === "Stories")).toHaveLength(1);
  });
});
