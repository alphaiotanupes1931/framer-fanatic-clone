import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { runFestivalSave } from "./festival-save-action";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

describe("festival save failures", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keeps the update draft and releases the Post button after failure, allowing retry", async () => {
    let posting = true;
    let body = "Festival announcement";
    const callbacks = {
      onSuccess: () => { body = ""; },
      onSettled: () => { posting = false; },
    };
    expect(await runFestivalSave(async () => { throw new Error("Save failed"); }, callbacks)).toBe(false);
    expect(posting).toBe(false);
    expect(body).toBe("Festival announcement");
    expect(toast.error).toHaveBeenCalledExactlyOnceWith("Save failed");

    posting = true;
    expect(await runFestivalSave(async () => {}, callbacks)).toBe(true);
    expect(posting).toBe(false);
    expect(body).toBe("");
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it.each(["update removal", "item removal", "item reordering"])("reports %s failures without rejecting", async () => {
    const success = vi.fn();
    await expect(runFestivalSave(async () => { throw new Error("Changes were not saved"); }, {
      onSuccess: success,
    })).resolves.toBe(false);
    expect(success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledExactlyOnceWith("Changes were not saved");
  });

  it("shows a fallback error and releases saving state for non-Error rejections", async () => {
    const settled = vi.fn();
    await expect(runFestivalSave(async () => { throw null; }, { onSettled: settled })).resolves.toBe(false);
    expect(toast.error).toHaveBeenCalledExactlyOnceWith("Could not save changes. Please try again.");
    expect(settled).toHaveBeenCalledOnce();
  });
});