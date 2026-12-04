import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, siteUrl } from "@/lib/utils";

export function PageQrCodeButton({
  path,
  pageName,
  className,
}: {
  path: string;
  pageName: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const url = siteUrl(path);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setImageUrl(null);
    void QRCode.toDataURL(url, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: "M",
    }).then((generated) => {
      if (active) setImageUrl(generated);
    }).catch(() => {
      if (active) toast.error("Could not create the QR code. Please try again.");
    });
    return () => {
      active = false;
    };
  }, [open, url]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the page link.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`QR Code for ${pageName}`}
        className={cn(
          "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-4 py-1.5 text-sm font-semibold text-foreground hover:text-primary",
          className,
        )}
      >
        <QrCode className="h-4 w-4" /> QR Code
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code</DialogTitle>
            <DialogDescription>
              Scan this code to open {pageName} on Planet Baltimore.
            </DialogDescription>
          </DialogHeader>
          <div className="mx-auto flex w-full max-w-[320px] items-center justify-center rounded-xl border bg-background p-3">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`QR code linking to ${pageName}`}
                width={640}
                height={640}
                className="h-auto w-full [image-rendering:pixelated]"
              />
            ) : (
              <div className="aspect-square w-full animate-pulse rounded-lg bg-muted" aria-label="Creating QR code" />
            )}
          </div>
          <p className="break-all text-center text-xs text-muted-foreground">{url}</p>
          <button
            type="button"
            onClick={() => void copyUrl()}
            className="mx-auto inline-flex min-h-9 items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:text-primary"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Link copied" : "Copy page link"}
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
