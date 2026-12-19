export type ArtistRequiredField = "neighborhood" | "avatar_url" | "banner_url";

export type ArtistRequiredFieldErrors = Partial<Record<ArtistRequiredField, string>>;

export function validateArtistRequiredFields(form: Record<ArtistRequiredField, string>): ArtistRequiredFieldErrors {
  const errors: ArtistRequiredFieldErrors = {};
  if (!form.neighborhood.trim()) errors.neighborhood = "Neighborhood is required.";
  if (!form.avatar_url.trim()) errors.avatar_url = "Page photo is required.";
  if (!form.banner_url.trim()) errors.banner_url = "Banner image is required.";
  return errors;
}
