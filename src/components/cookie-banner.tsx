import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";

const KEY = "pb-cookie-consent";

const STANDALONE_PREFIXES = [
  "/about",
  "/auth",
  "/onboarding",
  "/privacy",
  "/cookies",
  "/terms",
  "/welcome",
  "/reset-password",
  "/business-login",
  "/unsubscribe",
  "/admin",
];

function hasMobileBottomNav(pathname: string) {
  if (pathname === "/") return false;
  return !STANDALONE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function CookieBanner() {
  const [show, setShow] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {}
  }, []);
  if (pathname === "/dashboard") return null;
  if (!show) return null;
  const decide = (v: "accepted" | "declined") => {
    try { localStorage.setItem(KEY, v); } catch {}
    setShow(false);
  };
  const liftForMobileNav = hasMobileBottomNav(pathname);
  return (
    <div
      className={`fixed inset-x-0 z-[60] ${liftForMobileNav ? "bottom-[72px] lg:bottom-0" : "bottom-0"}`}
      style={liftForMobileNav ? undefined : { paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="border-t border-white/10 bg-neutral-900/95 px-3 py-2 text-white backdrop-blur md:px-6 dark:bg-card/95 dark:text-card-foreground dark:border-border">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0 flex-1 truncate text-[11px] leading-snug md:text-xs">
            We use cookies to keep you signed in. See our{" "}
            <Link to="/privacy" className="underline">Privacy</Link> and{" "}
            <Link to="/cookies" className="underline">Cookies</Link>.
          </div>
          <div className="flex flex-shrink-0 gap-1.5">
            <button
              onClick={() => decide("declined")}
              className="min-h-[36px] rounded-full border border-white/20 px-3.5 py-1.5 text-[11px] font-medium hover:bg-white/10 md:px-4 md:text-xs dark:border-border dark:hover:bg-hover"
            >
              Decline
            </button>
            <button
              onClick={() => decide("accepted")}
              className="min-h-[36px] rounded-full bg-white !text-neutral-900 px-3.5 py-1.5 text-[11px] font-semibold hover:brightness-95 md:px-4 md:text-xs dark:bg-orange dark:!text-white"
            >
              Accept
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}