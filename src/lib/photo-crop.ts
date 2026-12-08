export const PHOTO_CROP_TEMPLATES = [
  { label: "Square", aspect: 1, ratio: "1:1" },
  { label: "Landscape", aspect: 4 / 3, ratio: "4:3" },
  { label: "Portrait", aspect: 3 / 4, ratio: "3:4" },
  { label: "Wide", aspect: 16 / 9, ratio: "16:9" },
  { label: "Banner", aspect: 3, ratio: "3:1" },
] as const;

export function cropOutputSize(aspect: number, maxEdge: number) {
  return {
    width: aspect >= 1 ? maxEdge : Math.round(maxEdge * aspect),
    height: aspect >= 1 ? Math.round(maxEdge / aspect) : maxEdge,
  };
}