import { neighborhoodError } from "./neighborhood-required";

export const BUSINESS_REQUIRED_FIELDS = [
  "name",
  "business_offer",
  "subtype",
  "tagline",
  "neighborhood",
  "email",
  "phone",
  "address",
  "avatar_url",
  "banner_url",
] as const;

export type BusinessRequiredField = (typeof BUSINESS_REQUIRED_FIELDS)[number];
export type BusinessRequiredValues = Record<BusinessRequiredField, string>;
export type BusinessFieldErrors = Partial<Record<BusinessRequiredField, string>>;

/** Required fields for Create Business only. */
export function validateBusinessRequiredFields(
  form: BusinessRequiredValues,
  neighborhoods: readonly string[],
): BusinessFieldErrors {
  const errors: BusinessFieldErrors = {};
  const name = form.name.trim();
  const tagline = form.tagline.trim();
  const email = form.email.trim();

  if (!name) errors.name = "Name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  if (!form.business_offer.trim()) errors.business_offer = "Select what your business offers.";
  if (!form.subtype.trim()) errors.subtype = "Select a business type.";
  if (!tagline) errors.tagline = "Short description is required.";
  else if (tagline.length < 2) errors.tagline = "Short description must be at least 2 characters.";

  const missingNeighborhood = neighborhoodError("business", form.neighborhood, neighborhoods);
  if (missingNeighborhood) errors.neighborhood = missingNeighborhood;

  if (!email) errors.email = "Email is required.";
  else if (!/.+@.+\..+/.test(email)) errors.email = "Enter a valid email address.";
  if (!form.phone.trim()) errors.phone = "Phone is required.";
  if (!form.address.trim()) errors.address = "Address is required.";
  if (!form.avatar_url.trim()) errors.avatar_url = "Logo is required.";
  if (!form.banner_url.trim()) errors.banner_url = "Banner image is required.";

  return errors;
}
