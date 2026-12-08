import { describe, expect, it } from "vitest";
import { cropOutputSize } from "./photo-crop";

describe("photo crop templates", () => {
  it("exports the selected square shape", () => {
    expect(cropOutputSize(1, 1440)).toEqual({ width: 1440, height: 1440 });
  });
  it("exports the selected landscape shape", () => {
    expect(cropOutputSize(4 / 3, 1440)).toEqual({ width: 1440, height: 1080 });
  });
  it("exports the selected portrait shape", () => {
    expect(cropOutputSize(3 / 4, 1440)).toEqual({ width: 1080, height: 1440 });
  });
  it("exports the selected wide shape", () => {
    expect(cropOutputSize(16 / 9, 1440)).toEqual({ width: 1440, height: 810 });
  });
  it("retains the original shape when the full photo is selected", () => {
    expect(cropOutputSize(2 / 3, 1440)).toEqual({ width: 960, height: 1440 });
  });
});