import { describe, expect, it } from "vitest";
import {
  validateBusinessRequiredFields,
  type BusinessRequiredField,
  type BusinessRequiredValues,
} from "./business-required";

const neighborhoods = ["Abell", "Harwood", "York-Homeland"];
const completeRequiredFields: BusinessRequiredValues = {
  name: "Harwood Market",
  business_offer: "Both",
  subtype: "retail",
  tagline: "A neighborhood shop",
  neighborhood: "Harwood",
  email: "hello@example.com",
  phone: "410-555-0100",
  address: "123 Example Street",
  avatar_url: "https://example.com/logo.jpg",
  banner_url: "https://example.com/banner.jpg",
};

const missingCases: Array<{ field: BusinessRequiredField; message: string }> = [
  { field: "name", message: "Name is required." },
  { field: "business_offer", message: "Select what your business offers." },
  { field: "subtype", message: "Select a business type." },
  { field: "tagline", message: "Short description is required." },
  { field: "neighborhood", message: "Select a neighborhood." },
  { field: "email", message: "Email is required." },
  { field: "phone", message: "Phone is required." },
  { field: "address", message: "Address is required." },
  { field: "avatar_url", message: "Logo is required." },
  { field: "banner_url", message: "Banner image is required." },
];

describe("Create Business required fields", () => {
  it.each(missingCases)("requires $field", ({ field, message }) => {
    expect(validateBusinessRequiredFields({ ...completeRequiredFields, [field]: " " }, neighborhoods)).toEqual({
      [field]: message,
    });
  });

  it("keeps the existing minimum length for Name", () => {
    expect(validateBusinessRequiredFields({ ...completeRequiredFields, name: "A" }, neighborhoods)).toEqual({
      name: "Name must be at least 2 characters.",
    });
  });

  it("keeps the existing minimum length for Short description", () => {
    expect(validateBusinessRequiredFields({ ...completeRequiredFields, tagline: "A" }, neighborhoods)).toEqual({
      tagline: "Short description must be at least 2 characters.",
    });
  });

  it("keeps the existing Email format validation", () => {
    expect(validateBusinessRequiredFields({ ...completeRequiredFields, email: "not-an-email" }, neighborhoods)).toEqual({
      email: "Enter a valid email address.",
    });
  });

  it("accepts only a Neighborhood from the shared list", () => {
    expect(validateBusinessRequiredFields({ ...completeRequiredFields, neighborhood: "Somewhere Else" }, neighborhoods)).toEqual({
      neighborhood: "Select a neighborhood.",
    });
  });

  it("leaves About, Website and every other field optional", () => {
    const form = {
      ...completeRequiredFields,
      bio: "",
      website: "",
      mission: "",
    };
    expect(validateBusinessRequiredFields(form, neighborhoods)).toEqual({});
  });
});
