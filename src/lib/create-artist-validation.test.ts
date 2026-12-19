import { describe, expect, it } from "vitest";
import { validateArtistRequiredFields } from "./create-artist-validation";

const completeRequiredFields = {
  neighborhood: "Harwood",
  avatar_url: "https://example.com/photo.jpg",
  banner_url: "https://example.com/banner.jpg",
};

describe("Create Artist Page required fields", () => {
  it("requires a non-empty Neighborhood value", () => {
    expect(validateArtistRequiredFields({ ...completeRequiredFields, neighborhood: " " })).toEqual({
      neighborhood: "Neighborhood is required.",
    });
  });

  it("requires a Page photo", () => {
    expect(validateArtistRequiredFields({ ...completeRequiredFields, avatar_url: "" })).toEqual({
      avatar_url: "Page photo is required.",
    });
  });

  it("requires a Banner image", () => {
    expect(validateArtistRequiredFields({ ...completeRequiredFields, banner_url: "" })).toEqual({
      banner_url: "Banner image is required.",
    });
  });

  it("does not require Bio or Website", () => {
    const form = { ...completeRequiredFields, bio: "", website: "" };
    expect(validateArtistRequiredFields(form)).toEqual({});
  });
});
