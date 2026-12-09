import { toast } from "sonner";

/** Handles recoverable save failures for festival actions outside the item dialog. */
export async function runFestivalSave(
  save: () => Promise<void>,
  callbacks: { onSuccess?: () => void; onSettled?: () => void } = {},
): Promise<boolean> {
  try {
    await save();
    callbacks.onSuccess?.();
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Could not save changes. Please try again.");
    return false;
  } finally {
    callbacks.onSettled?.();
  }
}