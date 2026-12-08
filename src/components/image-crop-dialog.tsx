import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { decodeImage } from "@/lib/image-compress";
import { PHOTO_CROP_TEMPLATES, cropOutputSize } from "@/lib/photo-crop";
import { toast } from "sonner";

type Props = {
  file: File | null;
  /** width / height of the crop frame. 1 = square avatar, 3 = wide banner. */
  aspect?: number;
  /** longest edge of the exported image */
  maxEdge?: number;
  title?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCropped: (file: File) => void;
  /** Show the round avatar guide (defaults to on for square crops). */
  circleGuide?: boolean;
  /** Extra controls rendered under the zoom slider, e.g. aspect ratio chips. */
  extraControls?: React.ReactNode;
  /** Visual templates are on by default; set false only for a specialized cropper. */
  templates?: boolean;
};

const FRAME = 288;

export function ImageCropDialog({
  file,
  aspect = 1,
  maxEdge = 1024,
  title = "Crop your photo",
  open,
  onOpenChange,
  onCropped,
  circleGuide,
  extraControls,
  templates = true,
}: Props) {
  const [img, setImg] = useState<HTMLImageElement | ImageBitmap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const [selectedAspect, setSelectedAspect] = useState(aspect);
  const [selectedTemplate, setSelectedTemplate] = useState<string>(PHOTO_CROP_TEMPLATES.find((template) => template.aspect === aspect)?.label ?? "");
  const [manual, setManual] = useState(false);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const cropAspect = templates ? selectedAspect : aspect;
  const frameW = templates ? Math.min(FRAME, Math.round(320 * cropAspect)) : FRAME;
  const frameH = Math.round(frameW / cropAspect);

  useEffect(() => {
    let cancelled = false;
    if (!file || !open) return;
    setLoading(true);
    setImg(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setSelectedAspect(aspect);
    setSelectedTemplate(PHOTO_CROP_TEMPLATES.find((template) => template.aspect === aspect)?.label ?? "");
    setManual(false);
    decodeImage(file)
      .then((decoded) => {
        if (!cancelled) setImg(decoded);
      })
      .catch(() => {
        if (cancelled) return;
        toast.error("We could not open that photo. Try a JPG or PNG, or take a new screenshot of it.");
        onOpenChange(false);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [file, open, onOpenChange, aspect]);

  const natural = img
    ? {
        w: "naturalWidth" in img ? img.naturalWidth : img.width,
        h: "naturalHeight" in img ? img.naturalHeight : img.height,
      }
    : null;

  // Scale that makes the image cover the frame at zoom = 1.
  const baseScale = natural ? Math.max(frameW / natural.w, frameH / natural.h) : 1;
  const drawW = natural ? natural.w * baseScale * zoom : 0;
  const drawH = natural ? natural.h * baseScale * zoom : 0;

  const clamp = useCallback(
    (x: number, y: number) => {
      const maxX = Math.max(0, (drawW - frameW) / 2);
      const maxY = Math.max(0, (drawH - frameH) / 2);
      return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
    },
    [drawW, drawH, frameW, frameH],
  );

  useEffect(() => {
    setOffset((o) => clamp(o.x, o.y));
  }, [clamp]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (templates && !manual) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const d = drag.current;
    setOffset(clamp(d.ox + (e.clientX - d.x), d.oy + (e.clientY - d.y)));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const apply = async () => {
    if (!img || !natural || !file) return;
    const { width: outW, height: outH } = cropOutputSize(cropAspect, maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);

    const ratio = outW / frameW;
    const dx = (frameW - drawW) / 2 + offset.x;
    const dy = (frameH - drawH) / 2 + offset.y;
    ctx.drawImage(img as CanvasImageSource, dx * ratio, dy * ratio, drawW * ratio, drawH * ratio);

    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    if (!blob) {
      toast.error("Could not process that photo.");
      return;
    }
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    onCropped(new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() }));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4">
          {templates && <div className="w-full space-y-2">
            <p className="text-sm font-semibold">Choose a photo template</p>
            <p className="text-xs text-muted-foreground">Select a preview, then use your photo. No dragging needed.</p>
            <div className="grid grid-cols-3 gap-2">
              {[...PHOTO_CROP_TEMPLATES, { label: "Full photo", aspect: natural ? natural.w / natural.h : aspect, ratio: "Original" }].map((template) => (
                <button type="button" key={template.label} aria-label={`${template.label} template`} aria-pressed={selectedTemplate === template.label} disabled={!img} onClick={() => { setSelectedTemplate(template.label); setSelectedAspect(template.aspect); setZoom(1); setOffset({ x: 0, y: 0 }); }} className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 text-xs ${selectedTemplate === template.label ? "border-orange ring-1 ring-orange text-orange" : "border-border text-muted-foreground"}`}>
                  <span className="flex h-16 w-full items-center justify-center overflow-hidden rounded-md bg-muted">
                    <canvas role="img" aria-label={`${template.label} crop preview`} style={{ width: Math.min(72, 56 * template.aspect), height: Math.min(56, 72 / template.aspect) }} ref={(el) => {
                      if (!el || !img || !natural) return;
                      el.width = Math.round(Math.min(144, 112 * template.aspect));
                      el.height = Math.round(el.width / template.aspect);
                      const ctx = el.getContext("2d");
                      if (!ctx) return;
                      const scale = Math.max(el.width / natural.w, el.height / natural.h);
                      ctx.drawImage(img as CanvasImageSource, (el.width - natural.w * scale) / 2, (el.height - natural.h * scale) / 2, natural.w * scale, natural.h * scale);
                    }} />
                  </span>
                  <span className="font-semibold">{template.label}</span><span className="text-[10px]">{template.ratio}</span>
                </button>
              ))}
            </div>
          </div>}
          <div
            className="relative touch-none overflow-hidden rounded-lg bg-muted"
            style={{ width: frameW, height: frameH, maxWidth: "100%" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {loading && <div className="flex h-full items-center justify-center text-xs text-muted-foreground">Loading photo…</div>}
            {img && natural && (
              <canvas
                ref={(el) => {
                  if (!el) return;
                  el.width = frameW;
                  el.height = frameH;
                  const c = el.getContext("2d");
                  if (!c) return;
                  c.clearRect(0, 0, frameW, frameH);
                  c.imageSmoothingQuality = "high";
                  c.drawImage(
                    img as CanvasImageSource,
                    (frameW - drawW) / 2 + offset.x,
                    (frameH - drawH) / 2 + offset.y,
                    drawW,
                    drawH,
                  );
                }}
                role="img"
                aria-label="Selected photo crop"
                className={!templates || manual ? "cursor-grab active:cursor-grabbing" : ""}
              />
            )}
            {(circleGuide ?? true) && cropAspect === 1 && <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/80" />}
          </div>
          {templates && <Button type="button" variant="outline" size="sm" aria-expanded={manual} onClick={() => setManual((value) => !value)}>{manual ? "Hide adjustments" : "Adjust manually (optional)"}</Button>}
          {(!templates || manual) && <div className="flex w-full items-center gap-3">
            <span className="text-xs text-muted-foreground">Zoom</span>
            <Slider aria-label="Photo zoom" value={[zoom]} min={1} max={4} step={0.01} onValueChange={(v) => setZoom(v[0] ?? 1)} className="flex-1" />
          </div>}
          {extraControls}
          {(!templates || manual) && <p className="text-center text-xs text-muted-foreground">Drag the photo to reposition it.</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={apply} disabled={!img}>
            Use photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
