import { describe, expect, it } from "vitest";
import {
  validateArtsOrgRequiredFields,
  type ArtsOrgRequiredField,
  type ArtsOrgRequiredValues,
} from "./arts-org-required";

const neighborhoods = ["Abell", "Harwood", "York-Homeland"];
const completeRequiredFields: ArtsOrgRequiredValues = {
  name: "Station North Arts",
  subtype: "gallery",
  tagline: "A community arts organization",
  neighborhood: "Harwood",
  email: "hello@example.org",
  phone: "410-555-0100",
  address: "123 Example Street",
  avatar_url: "https://example.com/logo.jpg",
  banner_url: "https://example.com/banner.jpg",
};

const missingCases: Array<{ field: ArtsOrgRequiredField; message: string }> = [
  { field: "name", message: "Name is required." },
  { field: "subtype", message: "Select an organization type." },
  { field: "tagline", message: "Short description is required." },
  { field: "neighborhood", message: "Select a neighborhood." },
  { field: "email", message: "Email is required." },
  { field: "phone", message: "Phone is required." },
  { field: "address", message: "Address is required." },
  { field: "avatar_url", message: "Logo is required." },
  { field: "banner_url", message: "Banner image is required." },
];

describe("Create Arts Organization required fields", () => {
  it.each(missingCases)("requires $field", ({ field, message }) => {
    expect(validateArtsOrgRequiredFields({ ...completeRequiredFields, [field]: " " }, neighborhoods)).toEqual({
      [field]: message,
    });
  });

  it("keeps the existing minimum length for Name", () => {
    expect(validateArtsOrgRequiredFields({ ...completeRequiredFields, name: "A" }, neighborhoods)).toEqual({
      name: "Name must be at least 2 characters.",
    });
  });

  it("keeps the existing minimum length for Short description", () => {
    expect(validateArtsOrgRequiredFields({ ...completeRequiredFields, tagline: "A" }, neighborhoods)).toEqual({
      tagline: "Short description must be at least 2 characters.",
    });
  });

  it("keeps the existing Email format validation", () => {
    expect(validateArtsOrgRequiredFields({ ...completeRequiredFields, email: "not-an-email" }, neighborhoods)).toEqual({
      email: "Enter a valid email address.",
    });
  });

  it("accepts only a Neighborhood from the shared list", () => {
    expect(validateArtsOrgRequiredFields({ ...completeRequiredFields, neighborhood: "Somewhere Else" }, neighborhoods)).toEqual({
      neighborhood: "Select a neighborhood.",
    });
  });

  it("leaves About, Mission and every other field optional", () => {
    const form = {
      ...completeRequiredFields,
      bio: "",
      mission: "",
      website: "",
      business_offer: "",
    };
    expect(validateArtsOrgRequiredFields(form, neighborhoods)).toEqual({});
  });
});
