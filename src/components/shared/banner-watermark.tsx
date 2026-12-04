import { BANNER_RATIO, BANNER_SIZE_INCHES, BANNER_SIZE_PX } from "@/lib/media-guidelines";
import logo from "@/assets/pb-logo.png";

/**
 * Clean sizing watermark shown inside an empty banner box so people know
 * exactly how to resize their photo before uploading it.
 */
export function BannerWatermark({ className = "" }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden p-2 sm:p-4 bg-[linear-gradient(135deg,hsl(var(--muted))_0%,hsl(var(--background))_100%)] ${className}`}
    >
      {/* dashed guide frame in the exact banner ratio */}
      <div className="relative flex max-h-full w-[76%] max-w-md flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed border-foreground/15 bg-background/40 px-3 py-1.5 text-center backdrop-blur-[1px] sm:w-[86%] sm:gap-2 sm:px-4 sm:py-4">
        <img
          src={logo}
          alt="Planet Baltimore"
          className="h-4 w-auto opacity-40 grayscale sm:h-7 md:h-9"
        />
        <div className="text-xs font-black tracking-tight text-foreground/55 sm:text-base md:text-xl">
          {BANNER_SIZE_INCHES}
        </div>
        <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-foreground/35 sm:text-[11px] sm:tracking-[0.18em]">
          {BANNER_SIZE_PX} · {BANNER_RATIO}
        </div>
        <div className="hidden text-[10px] font-medium leading-relaxed text-foreground/35 sm:block sm:text-[11px]">
          Resize your photo to this shape so nothing gets cropped
        </div>
      </div>
    </div>
  );
}
