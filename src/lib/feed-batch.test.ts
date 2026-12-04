import { describe, expect, it, vi } from "vitest";
import { createKeyBatcher } from "./feed-batch";

describe("createKeyBatcher", () => {
  it("coalesces concurrent requests into a single batch call and caches results", async () => {
    const runBatch = vi.fn(async (keys: string[]) => {
      const out = new Map<string, number>();
      for (const k of keys) out.set(k, k.length);
      return out;
    });
    const batcher = createKeyBatcher(runBatch, () => 0, 5);

    const [a, b, aDup] = await Promise.all([
      batcher.get("alpha"),
      batcher.get("beta"),
      batcher.get("alpha"),
    ]);

    expect(runBatch).toHaveBeenCalledTimes(1);
    expect(runBatch).toHaveBeenCalledWith(["alpha", "beta"]);
    expect([a, b, aDup]).toEqual([5, 4, 5]);

    // Subsequent read hits cache without a second network batch
    expect(await batcher.get("alpha")).toBe(5);
    expect(runBatch).toHaveBeenCalledTimes(1);

    // Invalidation forces a fresh fetch only for the invalidated key
    batcher.invalidate("alpha");
    expect(await batcher.get("alpha")).toBe(5);
    expect(runBatch).toHaveBeenCalledTimes(2);
  });

  it("returns fallback values when a batch query throws", async () => {
    const runBatch = vi.fn(async () => {
      throw new Error("network down");
    });
    const batcher = createKeyBatcher(runBatch, () => false, 5);

    const res = await batcher.get("event-1");
    expect(res).toBe(false);
  });
});