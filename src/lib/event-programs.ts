export type EventProgram = {
  id: string; title: string; image: string; type: string; date: string;
  startTime: string; endTime: string; venue: string; description: string;
  website: string; participants: string; capacity: string; price?: string;
};

/** Convert an activation's dollar price to cents. Blank and zero are free. */
export function programPriceCents(value: string | number | undefined): number | null {
  const text = String(value ?? "").trim();
  if (!text) return 0;
  if (!/^(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return Number.isSafeInteger(cents) && cents <= 10_000_000 ? cents : null;
}

export function eventPrograms(value: unknown): EventProgram[] {
  if (typeof value === "string") {
    try { return eventPrograms(JSON.parse(value)); } catch { return []; }
  }
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!item || typeof item !== "object" || typeof item.title !== "string" || !item.title.trim()) return [];
    const text = (key: string) => typeof item[key] === "string" ? item[key] : "";
    const price = typeof item.price === "number" ? String(item.price) : text("price");
    return [{ id: text("id") || `program-${index}`, title: text("title"), image: text("image"), type: text("type"), date: text("date"), startTime: text("startTime"), endTime: text("endTime"), venue: text("venue"), description: text("description"), website: text("website"), participants: text("participants"), capacity: typeof item.capacity === "number" && Number.isInteger(item.capacity) && item.capacity > 0 ? String(item.capacity) : text("capacity"), ...(Object.prototype.hasOwnProperty.call(item, "price") ? { price } : {}) }];
  });
}

export function programError(program: EventProgram): string | null {
  if (!program.title.trim()) return "Enter an activation title.";
  if (program.startTime && program.endTime && program.endTime <= program.startTime) return "End time must be after the start time.";
  if (program.capacity && (!/^[1-9][0-9]*$/.test(program.capacity) || Number(program.capacity) > 100000)) return "Enter a capacity from 1 to 100,000, or leave it blank for unlimited.";
  if (programPriceCents(program.price) === null) return "Enter a price from $0 to $100,000, or leave it blank for free.";
  if (program.website && !programWebsite(program.website)) return "Enter a valid http or https website.";
  return null;
}

export function programWebsite(value: string): string | null {
  if (!value.trim()) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return ["https:", "http:"].includes(url.protocol) && url.hostname.includes(".") ? url.href : null;
  } catch { return null; }
}

export function activationPrograms(details: unknown, eventId: string, section: string): EventProgram[] {
  if (!details || typeof details !== "object" || !["performers", "experiences", "schedule"].includes(section)) return [];
  const items = (details as Record<string, unknown>)[section];
  if (!Array.isArray(items)) return [];
  const item = items.find((entry) => entry && typeof entry === "object" && entry.registration_id === eventId);
  return eventPrograms(item?.programs);
}

export function activationWebsite(details: unknown, eventId: string, section: string): string | null {
  if (!details || typeof details !== "object" || !["performers", "experiences", "schedule"].includes(section)) return null;
  const items = (details as Record<string, unknown>)[section];
  if (!Array.isArray(items)) return null;
  const item = items.find((entry) => entry && typeof entry === "object" && entry.registration_id === eventId);
  return typeof item?.website === "string" ? programWebsite(item.website.trim()) : null;
}
