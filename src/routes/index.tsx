import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import heroVideoAsset from "@/assets/hero.mp4.asset.json";
import heroVideoWebmAsset from "@/assets/hero.webm.asset.json";
import heroMobileImg from "@/assets/baltimore-hero-mobile.jpg";
import { assetUrl } from "@/lib/utils";
import { stripHtml, truncateText } from "@/lib/text-utils";
import terrellSpeaks from "@/assets/terrell-speaks.jpg";
import pbLogo from "@/assets/planet-baltimore-logo";
import pbLogoDark from "@/assets/planet-baltimore-logo";
import { useSiteContent, siteText, siteColor } from "@/hooks/use-site-content";
import { SiteColorInjector } from "@/components/site-color-injector";
import { Img } from "@/components/shared/smart-img";
import { useSmartImageUrl } from "@/components/smart-image";
import { pageHead } from "@/lib/seo";
import { popPostAuthRedirect } from "@/lib/pending-join";
import { getStaffMode } from "@/lib/staff-mode";
import { ONBOARDING_FIELDS, profileNeedsOnboarding } from "@/lib/onboarding";

export const Route = createFileRoute("/")({
  head: () => ({
    ...pageHead({
      path: "/",
      title: "Planet Baltimore | Baltimore Events, Artists and Neighborhoods",
      description: "Find Baltimore events, artists, small businesses and neighborhood news in one place, and support the people making the city.",
    }),
    links: [
      { rel: "canonical", href: "https://planetbaltimore.com/" },
      { rel: "preload", as: "image", href: heroMobileImg, fetchPriority: "high" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Planet Baltimore",
          url: "https://planetbaltimore.com",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://planetbaltimore.com/search?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  // Email-confirmation links land here. If this session is a fresh signup or
  // had somewhere to go before auth (e.g. buying a ticket), send them onward.
  useEffect(() => {
    (async () => {
      try {
        const pending = popPostAuthRedirect(false);
        const fresh = localStorage.getItem("pb_new_signup") === "1";
        if (!pending && !fresh) return;
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user.id;
        if (!uid) return;
        const { data: p } = await supabase
          .from("profiles")
          .select(ONBOARDING_FIELDS)
          .eq("id", uid)
          .maybeSingle();
        if (profileNeedsOnboarding(p as never) && !getStaffMode()) {
          window.location.replace("/onboarding");
          return;
        }
        if (pending) {
          window.location.replace(pending);
        }
      } catch { /* non-fatal: stay on home */ }
    })();
  }, []);
  return (
    <div className="min-h-screen bg-blue text-ink overflow-x-hidden font-sans">
      <SiteColorInjector />
      <ScrollProgress />
      <Nav />
      <Hero />
      <CreatorsFans />
      <Features />
      <StoriesRotation />
      
      <CTA />
      <Footer />
    </div>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="fixed top-0 inset-x-0 z-[70] h-[3px] bg-paper origin-left pointer-events-none"
    />
  );
}


function Magnetic({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });
  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    x.set(dx * 0.28);
    y.set(dy * 0.35);
  }
  function onLeave() { x.set(0); y.set(0); }
  return (
    <motion.div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} style={{ x: sx, y: sy }} className={className}>
      {children}
    </motion.div>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  return (
    <header className="absolute top-0 inset-x-0 z-50 px-5 md:px-10 pt-5 md:pt-6">
      <div className="flex items-center justify-between text-paper">
        {/* Desktop left nav */}
        <nav className="hidden md:flex items-center gap-6 text-base font-medium">
          <Link to="/about" className="rounded-full border border-paper/70 px-5 py-2 text-sm hover:bg-paper hover:text-ink transition-colors">About</Link>
        </nav>

        {/* Mobile/tablet logo (left-aligned) */}
        <motion.a
          href="/"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex md:hidden items-center gap-2"
        >
          <img
            src={pbLogo}
            alt="Planet Baltimore"
            width={32}
            height={32}
            className="w-8 h-8 rounded-md bg-paper object-contain p-0.5"
          />
          <span className="font-display text-base font-extrabold tracking-tight uppercase">Planet Baltimore</span>
        </motion.a>

        {/* Desktop centered logo */}
        <motion.a
          href="/"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="hidden md:flex lg:absolute lg:left-1/2 lg:-translate-x-1/2 items-center gap-2"
        >
          <img
            src={pbLogo}
            alt="Planet Baltimore"
            width={36}
            height={36}
            className="w-9 h-9 rounded-md bg-paper object-contain p-0.5"
          />
          <span className="font-display text-lg md:text-xl font-extrabold tracking-tight uppercase">Planet Baltimore</span>
        </motion.a>

        {/* Desktop right actions */}
        <div className="hidden md:flex items-center gap-3">
          {signedIn ? (
            <Link to="/dashboard" className="rounded-full bg-paper text-ink px-5 py-2 text-sm font-medium hover:bg-ink hover:text-paper transition-colors">Dashboard</Link>
          ) : (
            <>
              <Link to="/auth" className="rounded-full border border-paper/70 px-5 py-2 text-sm hover:bg-paper hover:text-ink transition-colors">Log in</Link>
              <Link to="/auth" className="rounded-full bg-paper text-ink px-5 py-2 text-sm font-medium hover:bg-ink hover:text-paper transition-colors">Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-paper/70 text-paper hover:bg-paper hover:text-ink transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile menu overlay */}
      <motion.div
        initial={false}
        animate={open ? { opacity: 1, pointerEvents: "auto" } : { opacity: 0, pointerEvents: "none" }}
        transition={{ duration: 0.3 }}
        className="md:hidden fixed inset-0 z-[60] bg-ink text-paper"
      >
        <div className="flex items-center justify-between px-6 pt-6">
          <div className="flex items-center gap-2">
            <Img src={pbLogo} alt="" width={32} height={32} className="w-8 h-8 rounded-md bg-paper object-contain p-0.5" />
            <span className="font-display text-base font-extrabold tracking-tight uppercase">Planet Baltimore</span>
          </div>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-paper/40 hover:bg-paper hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="px-6 mt-16 flex flex-col gap-6 font-display text-4xl tracking-[-0.04em]">
          {[
            { href: "/about", label: "About" },
            { href: signedIn ? "/dashboard" : "/auth", label: signedIn ? "Dashboard" : "Log in" },
          ].map((l) => (
            <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="hover:text-blue transition-colors">{l.label}</a>
          ))}
        </nav>
        <div className="px-6 mt-12">
          <Link to={signedIn ? "/dashboard" : "/auth"} onClick={() => setOpen(false)} className="inline-flex rounded-full bg-paper text-ink px-6 py-3 text-base font-medium">{signedIn ? "Go to Dashboard" : "Get Started"}</Link>
        </div>
      </motion.div>
    </header>
  );
}


function Hero() {
  const { content } = useSiteContent();
  const line1 = siteText(content, "hero.line1").replace(/\.$/, "");
  const line2 = siteText(content, "hero.line2").replace(/\.$/, "");
  const subtitle = siteText(content, "hero.subtitle");
  const ctaLabel = siteText(content, "hero.cta");
  const heroText = siteText(content, "colors.heroText").trim() || "#FCFCFA";
  const line1Color = siteColor(content, "hero.line1") || "#FFFFFF";
  const line2Color = siteColor(content, "hero.line2") || "#FFFFFF";
  const subtitleColor = siteColor(content, "hero.subtitle");
  const ctaColor = siteColor(content, "hero.cta");
  return (
    <section className="relative min-h-[80vh] md:min-h-screen w-full overflow-hidden">
      <HeroParallax />
      <div className="absolute inset-0 bg-ink/30" />
      {/* Subtle grain */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] mix-blend-overlay pointer-events-none"
        style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }}
      />

      {/* Headline + sub + CTAs */}
      <div className="absolute bottom-10 md:bottom-16 left-0 right-0 px-5 md:px-10">
        <div className="font-display font-medium text-[clamp(2rem,10vw,11rem)] leading-[0.95] md:leading-[0.88] tracking-[-0.03em] md:tracking-[-0.045em] break-words" style={{ color: heroText }}>
          <AnimatedHeadline lines={[line1, line2]} colors={[line1Color, line2Color]} />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 md:mt-7 flex flex-col md:flex-row md:items-end md:justify-between gap-6 md:gap-10"
        >
          <p className="max-w-md text-sm md:text-base leading-relaxed" style={subtitleColor ? { color: subtitleColor } : { color: "rgba(252,252,250,0.8)" }}>
            {subtitle}
          </p>

          <div className="hidden md:flex items-center gap-3">
            <Magnetic>
              <Link
                to="/auth"
                className="group inline-flex items-center gap-2 rounded-full bg-paper pl-6 pr-2 py-2 text-sm font-medium hover:bg-ink hover:text-paper transition-colors text-ink"
              >
                <span style={ctaColor ? { color: ctaColor } : undefined}>{ctaLabel}</span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-ink text-paper group-hover:bg-paper group-hover:text-ink transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </span>
              </Link>
            </Magnetic>
            <Link to="/about" className="text-sm text-paper/80 hover:text-paper underline-offset-4 hover:underline transition-colors">Learn more →</Link>
          </div>
        </motion.div>

        {/* Mobile CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 md:hidden"
        >
          <Link
            to="/auth"
            className="group inline-flex items-center gap-2 rounded-full bg-paper pl-5 pr-1.5 py-1.5 text-sm font-medium text-ink"
          >
            <span style={ctaColor ? { color: ctaColor } : undefined}>{ctaLabel}</span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-ink text-paper">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </span>
          </Link>
        </motion.div>
      </div>

    </section>
  );
}

function StaggeredQuote({ text, className, color }: { text: string; className?: string; color?: string }) {
  return (
    <motion.blockquote
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      style={color ? { color } : undefined}
    >
      {text}
    </motion.blockquote>
  );
}

function QuoteSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { content } = useSiteContent();
  const quoteText = siteText(content, "quote.text");
  const quoteAuthor = siteText(content, "quote.author");
  const quoteTextColor = siteColor(content, "quote.text");
  const quoteAuthorColor = siteColor(content, "quote.author");
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], ["10%", "-10%"]);

  return (
    <section ref={ref} className="relative w-full overflow-hidden bg-paper">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-ink/10" />
      <div className="relative max-w-[1200px] mx-auto px-5 md:px-10 py-16 md:py-32 lg:py-40">
        <div className="grid lg:grid-cols-[1fr_1.5fr] gap-10 md:gap-14 lg:gap-20 items-center">
          {/* Portrait with parallax */}
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto lg:mx-0 w-full max-w-[260px] sm:max-w-[340px]"
          >
            <motion.div style={{ y: imageY }}>
              <div className="relative aspect-square overflow-hidden rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)]">
                <img
                  src={terrellSpeaks}
                  alt="Terrell Speaks"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </motion.div>

          {/* Quote */}
          <div className="text-ink">
            <StaggeredQuote
              text={quoteText}
              className={"font-display text-[clamp(1.35rem,3.2vw,3.2rem)] leading-[1.2] md:leading-[1.15] tracking-[-0.02em]"}
              color={quoteTextColor || undefined}
            />
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 md:mt-10 font-display text-sm md:text-lg tracking-wide text-ink/60"
              style={quoteAuthorColor ? { color: quoteAuthorColor } : undefined}
            >
              {quoteAuthor}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroParallax() {
  const ref = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showVideo, setShowVideo] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);

  useEffect(() => {
    // Defer video mount to after LCP / first paint so the hero image isn't blocked.
    if (typeof window === "undefined") return;
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const idle = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 600));
    const handle = idle(() => setShowVideo(true));
    return () => {
      const cancel = (window as any).cancelIdleCallback;
      if (cancel && typeof handle === "number") cancel(handle);
    };
  }, []);

  useEffect(() => {
    if (!showVideo || !ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const vid = videoRef.current;
        if (!vid || !entry) return;
        if (entry.isIntersecting) void vid.play().catch(() => {});
        else vid.pause();
      },
      { threshold: 0.05 },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [showVideo]);

  return (
    <motion.div ref={ref} style={{ y, scale }} className="absolute inset-0">
      {/* Mobile hero image */}
      <img
        src={heroMobileImg}
        alt="Baltimore skyline at sunset from Patterson Park"
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover md:hidden"
        style={{ width: "100%", height: "100%" }}
      />
      {/* Desktop fallback image (behind video) */}
      <img
        src={heroMobileImg}
        alt=""
        aria-hidden
        loading="eager"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover hidden md:block"
        style={{ width: "100%", height: "100%" }}
      />
      {/* Video: desktop only */}
      {showVideo && (
        <div className="absolute inset-0 hidden md:block pointer-events-none">
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={heroMobileImg}
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src={assetUrl(heroVideoWebmAsset.url)} type="video/webm" />
            <source src={assetUrl(heroVideoAsset.url)} type="video/mp4" />
          </video>
        </div>
      )}
    </motion.div>
  );
}

function AnimatedHeadline({ lines, colors }: { lines: string[]; colors?: (string | undefined)[] }) {
  return (
    <h1>
      {lines.map((line, li) => (
        <span key={li} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]" style={colors?.[li] ? { color: colors[li] } : undefined}>
          <span className="block">
            {line.split(" ").map((word, wi) => (
              <span key={wi} className="inline-block overflow-hidden align-baseline pb-[0.08em] -mb-[0.08em] mr-[0.25em]">
                <motion.span
                  initial={{ y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.55, delay: 0.05 + (li * line.split(" ").length + wi) * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </span>
        </span>
      ))}
    </h1>
  );
}

function ScrollHeadline({ lines, className, colors }: { lines: string[]; className?: string; colors?: (string | undefined)[] }) {
  return (
    <h2 className={className}>
      {lines.map((line, li) => (
        <span key={li} className="block" style={colors?.[li] ? { color: colors[li] } : undefined}>{line}</span>
      ))}
    </h2>
  );
}

function TiltCard({ index, img, title, body }: { index: number; img: string; title: string; body: string }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const sx = useSpring(rx, { stiffness: 200, damping: 18 });
  const sy = useSpring(ry, { stiffness: 200, damping: 18 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glow = useTransform([gx, gy], ([x, y]) =>
    `radial-gradient(420px circle at ${x}% ${y}%, rgba(255,255,255,0.18), transparent 55%)`
  );

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * 12);
    rx.set(-py * 12);
    gx.set(((e.clientX - r.left) / r.width) * 100);
    gy.set(((e.clientY - r.top) / r.height) * 100);
  }
  function onLeave() { rx.set(0); ry.set(0); }

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay: index * 0.12, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX: sx, rotateY: sy, transformPerspective: 1000 }}
      className="group relative rounded-3xl bg-ink text-paper overflow-hidden will-change-transform"
    >
      {/* Cursor-follow spotlight */}
      <motion.div
        aria-hidden
        style={{ background: glow }}
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="aspect-[4/5] overflow-hidden">
        <motion.img
          src={img}
          alt=""
          loading="lazy"
          width={1024}
          height={1280}
          className="w-full h-full object-cover"
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.6 }}
        />
      </div>
      <div className="p-8">
        <h3 className="font-display text-3xl font-medium tracking-tight">{title}</h3>
        <p className="mt-3 text-paper/70 leading-relaxed">{body}</p>
      </div>
    </motion.div>
  );
}

function CreatorsFans() {
  const { content } = useSiteContent();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const openAppPage = (destination: string) => {
    if (signedIn) {
      window.location.assign(destination);
      return;
    }
    try { sessionStorage.setItem("pb_post_auth_redirect", destination); } catch { /* ignore */ }
    window.location.assign("/auth");
  };

  return (
    <section
      id="creators"
      className="relative overflow-hidden bg-blue-deep px-5 md:px-10 py-24 md:py-36"
    >
      {/* Top hairline to bridge from hero */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-paper/10" />

      <div className="relative mx-auto max-w-[1280px]">
        <ScrollHeadline
          lines={[siteText(content, "creators.headline.line1"), siteText(content, "creators.headline.line2")]}
          colors={[siteColor(content, "creators.headline.line1"), siteColor(content, "creators.headline.line2")]}
          className="font-display text-paper font-medium text-[clamp(2.25rem,6.5vw,6.5rem)] leading-[0.95] md:leading-[0.9] tracking-[-0.04em] md:tracking-[-0.05em] text-center max-w-5xl mx-auto"
        />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 md:mt-20 grid sm:grid-cols-2 gap-4 md:gap-5"
        >
          {[
            { t: siteText(content, "creators.card1.title"), b: siteText(content, "creators.card1.body"), cta: siteText(content, "creators.card1.cta"), tc: siteColor(content, "creators.card1.title"), bc: siteColor(content, "creators.card1.body"), cc: siteColor(content, "creators.card1.cta"), primary: true, destination: "/calendar" },
            { t: siteText(content, "creators.card2.title"), b: siteText(content, "creators.card2.body"), cta: siteText(content, "creators.card2.cta"), tc: siteColor(content, "creators.card2.title"), bc: siteColor(content, "creators.card2.body"), cc: siteColor(content, "creators.card2.cta"), primary: true, destination: "/discover" },
          ].map((c) => (
            <div
              key={c.t}
              className="group relative rounded-3xl border border-paper/10 text-paper p-8 md:p-10 transition-colors hover:border-paper/25"
              style={{ backgroundColor: (c as { bg?: string }).bg || "#1A1A1A" }}
            >
              <h3 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium text-paper tracking-tight" style={c.tc ? { color: c.tc } : undefined}>{c.t}</h3>
              <p className="mt-4 text-paper/70 text-[15px] md:text-base leading-relaxed max-w-md" style={c.bc ? { color: c.bc } : undefined}>{c.b}</p>
              <button
                type="button"
                onClick={() => openAppPage(c.destination)}
                className="mt-8 inline-flex items-center gap-2 rounded-full pl-5 pr-1.5 py-1.5 text-sm font-medium transition-colors bg-paper text-ink hover:bg-ink hover:text-paper"
              >
                <span>{c.cta}</span>
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-ink text-paper">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </span>
              </button>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}



function Features() {
  const { content } = useSiteContent();
  const headingColor = siteColor(content, "features.heading");
  const subtitleColor = siteColor(content, "features.subtitle");
  return (
    <section id="features" className="relative px-5 md:px-10 py-24 md:py-32" style={{ backgroundColor: "#d8542c" }}>
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-paper/10" />
      <div className="mx-auto max-w-[1280px]">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="font-display text-white font-medium text-[clamp(2.25rem,6.5vw,6.5rem)] leading-[0.95] md:leading-[0.9] tracking-[-0.04em] md:tracking-[-0.05em] max-w-5xl"
          style={headingColor ? { color: headingColor } : undefined}
        >
          {siteText(content, "features.heading")}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="mt-5 max-w-xl text-white/80 text-base md:text-lg"
          style={subtitleColor ? { color: subtitleColor } : undefined}
        >
          {siteText(content, "features.subtitle")}
        </motion.p>
        <DailyCreators />
        <NextRefreshCountdown />
      </div>
    </section>
  );
}

type DailyCreator = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  category: string | null;
  role: string | null;
  is_founder?: boolean | null;
  score?: number;
  kind?: "artist" | "business" | "arts_org";
  slug?: string | null;
};

function formatCreatorLabel(category?: string | null) {
  if (!category) return "Artist";
  const c = category.trim().toLowerCase();
  if (!c || c === "resident" || c === "visitor") return "Artist";
  if (c === "business") return "Business";
  if (c === "arts_org" || c === "arts organization") return "Arts Organization";
  // Only show recognized creator categories; everything else (legacy
  // imports like "resident", "business_owner") collapses to "Artist".
  const allowed = new Set([
    "musician","podcaster","visual artist","photographer","videographer",
    "filmmaker","fashion designer","graphic designer","writer","poet",
    "dancer","dj","producer","comedian","chef / culinary","tattoo artist",
    "muralist","curator","event organizer","artist",
  ]);
  if (!allowed.has(c)) return "Artist";
  return c.replace(/\b\w/g, (m) => m.toUpperCase());
}

function DailyCreators() {
  const [creators, setCreators] = useState<DailyCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Pool: artists (profiles) + businesses + arts orgs, rotating every 6 hours.
      const [artistsRes, orgsRes] = await Promise.all([
        supabase.rpc("top_creators", { lim: 60 }),
        supabase
          .from("organizations")
          .select("id, name, slug, avatar_url, type")
          .in("type", ["business", "arts_org"])
          .not("avatar_url", "is", null)
          .limit(60) as unknown as Promise<{ data: Array<{ id: string; name: string | null; slug: string | null; avatar_url: string | null; type: string }> | null }>,
      ]);
      if (cancelled) return;
      const artists: DailyCreator[] = ((artistsRes.data ?? []) as DailyCreator[])
        .filter((c) => !!c.avatar_url && !c.is_founder)
        .map((c) => ({ ...c, kind: "artist" as const }));
      const orgs: DailyCreator[] = (orgsRes.data ?? [])
        .filter((o) => !!o.avatar_url && !!o.slug)
        .map((o) => ({
          id: o.id,
          display_name: o.name,
          username: null,
          avatar_url: o.avatar_url,
          category: o.type,
          role: null,
          slug: o.slug,
          kind: o.type === "business" ? ("business" as const) : ("arts_org" as const),
        }));
      const pool = [...artists, ...orgs];
      if (pool.length <= 3) {
        setCreators(pool);
      } else {
        // Rotate every 6 hours (4 buckets per day)
        const bucket = Math.floor(Date.now() / (6 * 3_600_000));
        const picked: DailyCreator[] = [];
        const used = new Set<number>();
        let i = 0;
        while (picked.length < 3 && used.size < pool.length) {
          const idx = (bucket * 3 + i * 7) % pool.length;
          if (!used.has(idx)) {
            used.add(idx);
            picked.push(pool[idx]);
          }
          i++;
          if (i > pool.length * 2) break;
        }
        setCreators(picked);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="mt-12 md:mt-20 grid md:grid-cols-3 gap-4 md:gap-5 max-md:flex max-md:overflow-x-auto max-md:snap-x max-md:snap-mandatory max-md:-mx-5 max-md:px-5 max-md:gap-4 max-md:pb-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/5] max-md:aspect-[3/4] max-md:w-[82vw] max-md:shrink-0 rounded-3xl bg-white/10 animate-pulse" />
        ))}
      </div>
    );
  }

  if (creators.length === 0) {
    return (
      <div className="mt-12 md:mt-20 rounded-3xl border border-white/20 bg-white/5 p-10 max-md:p-6 text-center text-white/80">
        New creators joining soon. Be one of the first.
      </div>
    );
  }

  return (
    <div className="mt-12 md:mt-20 grid md:grid-cols-3 gap-4 md:gap-5 max-md:flex max-md:overflow-x-auto max-md:snap-x max-md:snap-mandatory max-md:-mx-5 max-md:px-5 max-md:gap-4 max-md:pb-2">
      {creators.map((c, i) => (
        <motion.a
          key={c.id}
          href={
            c.kind === "business" || c.kind === "arts_org"
              ? c.slug ? `/o/${c.slug}` : "#"
              : c.username ? `/${c.username}` : "#"
          }
          onClick={(e) => {
            const target =
              c.kind === "business" || c.kind === "arts_org"
                ? c.slug ? `/o/${c.slug}` : null
                : c.username ? `/${c.username}` : null;
            if (!target) { e.preventDefault(); return; }
            if (!signedIn) {
              e.preventDefault();
              try { sessionStorage.setItem("pb_post_auth_redirect", target); } catch { /* ignore */ }
              window.location.href = `/auth?redirect=${encodeURIComponent(target)}`;
            }
          }}
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="group relative rounded-3xl bg-ink text-paper overflow-hidden block max-md:w-[82vw] max-md:shrink-0 max-md:snap-start aspect-square"
        >
          {c.avatar_url ? (
            <CreatorAvatar src={c.avatar_url} alt={c.display_name ?? "Creator"} />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-paper/40 text-6xl max-md:text-4xl font-display bg-ink/60">
              {(c.display_name ?? "?").slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent p-6 md:p-7 max-md:p-4 pt-20 md:pt-24 max-md:pt-16">
            <h3 className="font-display text-2xl md:text-3xl max-md:text-xl font-medium tracking-tight">
              {c.display_name ?? c.username ?? "Baltimore creator"}
            </h3>
            <p className="mt-2 text-paper/70 text-sm md:text-base max-md:text-xs">
              {formatCreatorLabel(c.category)}
            </p>
          </div>
        </motion.a>
      ))}
    </div>
  );
}


function NextRefreshCountdown() {
  return <NextRefreshCountdownInner />;
}

function CreatorAvatar({ src, alt }: { src: string; alt: string }) {
  const url = useSmartImageUrl(src, "avatars");
  if (!url) return null;
  return (
    <motion.img
      src={url}
      alt={alt}
      loading="lazy"
      className="absolute inset-0 w-full h-full object-cover object-center"
      whileHover={{ scale: 1.06 }}
      transition={{ duration: 0.6 }}
    />
  );
}

function NextRefreshCountdownInner() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const period = 6 * 3_600_000;
      const ms = period - (now.getTime() % period);
      const h = Math.floor(ms / 3_600_000);
      const m = Math.floor((ms % 3_600_000) / 60_000);
      const s = Math.floor((ms % 60_000) / 1000);
      setLabel(`${h}h ${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="mt-8 md:mt-10 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs md:text-sm text-white/85 backdrop-blur">
      <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
      Next change in <span className="font-mono tabular-nums">{label}</span>
    </div>
  );
}

function CTA() {
  return <CTAInner />;
}

type StoryRow = {
  id: string;
  title: string | null;
  excerpt: string | null;
  cover_url: string | null;
  author_name: string | null;
  author_username: string | null;
  author_avatar: string | null;
};

function StoriesRotation() {
  const [stories, setStories] = useState<StoryRow[]>([]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const gate = (storyId: string) => (e: React.MouseEvent) => {
    if (signedIn) return;
    e.preventDefault();
    const target = `/stories/${storyId}`;
    try { sessionStorage.setItem("pb_post_auth_redirect", target); } catch { /* ignore */ }
    window.location.href = `/auth?redirect=${encodeURIComponent(target)}`;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.rpc("public_rotating_stories", { lim: 15 });
      if (cancelled) return;
      const rows = (data ?? []) as StoryRow[];
      // Deterministic daily rotation seeded by day-of-year, then auto-advance every 6s
      if (rows.length > 0) {
        const now = new Date();
        const start = Date.UTC(now.getUTCFullYear(), 0, 0);
        const dayOfYear = Math.floor((now.getTime() - start) / 86_400_000);
        setIdx(dayOfYear % rows.length);
      }
      setStories(rows);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (stories.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % stories.length), 6000);
    return () => clearInterval(t);
  }, [stories.length]);

  if (loading || stories.length === 0) {
    return (
      <section className="relative w-full overflow-hidden bg-paper">
        <div className="relative max-w-[1200px] mx-auto px-5 md:px-10 py-16 md:py-24" />
      </section>
    );
  }

  const s = stories[idx];
  return (
    <section className="relative w-full overflow-hidden bg-paper">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-ink/10" />
      <div className="relative max-w-[1200px] mx-auto px-5 md:px-10 py-16 md:py-32 lg:py-40">
        <div className="mb-8 md:mb-12 flex items-center justify-between">
          <div className="text-[10px] md:text-xs uppercase tracking-widest text-ink/50">Stories from Baltimore</div>
          <div className="flex items-center gap-0.5">
            {stories.slice(0, Math.min(stories.length, 8)).map((_, i) => (
              <button
                key={i}
                aria-label={`Story ${i + 1}`}
                onClick={() => setIdx(i)}
                className="inline-flex h-8 min-w-[24px] items-center justify-center px-1"
              >
                <span className={`block h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-ink" : "w-1.5 bg-ink/25"}`} />
              </button>
            ))}
          </div>
        </div>
        <motion.div
          key={s.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="grid lg:grid-cols-[1fr_1.5fr] gap-10 md:gap-14 lg:gap-20 items-center"
        >
          <Link to="/stories/$storyId" params={{ storyId: s.id }} onClick={gate(s.id)} className="relative mx-auto lg:mx-0 w-full max-w-[340px] sm:max-w-[400px] group">
            <div className="relative aspect-square overflow-hidden rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] bg-ink/5">
              {s.cover_url ? (
                <Img
                  src={s.cover_url}
                  alt={s.title ?? ""}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : s.author_avatar ? (
                <Img src={s.author_avatar} alt={s.author_name ?? ""} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-ink/30 text-6xl font-display">
                  {(s.author_name ?? "B").slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
          </Link>
          <div className="text-ink">
            <Link
              to="/stories/$storyId"
              params={{ storyId: s.id }}
              onClick={gate(s.id)}
              className="block font-display text-[clamp(1.35rem,3.2vw,3.2rem)] leading-[1.2] md:leading-[1.15] tracking-[-0.02em] line-clamp-2 break-words hover:underline"
            >
              {s.title || "Untitled story"}
            </Link>
            {s.excerpt && (
              <p className="mt-5 md:mt-7 text-ink/70 text-base md:text-lg leading-relaxed max-w-2xl break-words">
                {`${truncateText(s.excerpt, 120).replace(/\.{3}$/, "")}...`}
              </p>
            )}
            <div className="mt-6 md:mt-10 font-display text-sm md:text-lg tracking-wide text-ink/60">
              {s.author_name ?? "Anonymous"}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function CTAInner() {
  const { content } = useSiteContent();
  const line1 = siteText(content, "cta.line1");
  const line2 = siteText(content, "cta.line2");
  const btn = siteText(content, "cta.button");
  const line1Color = siteColor(content, "cta.line1");
  const line2Color = siteColor(content, "cta.line2");
  const btnColor = siteColor(content, "cta.button");
  return (
    <section className="relative overflow-hidden px-5 md:px-10 py-24 md:py-36" style={{ backgroundColor: "#d8542c" }}>
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-paper/10" />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9 }}
        className="mx-auto max-w-[1280px] text-center"
      >
        <h2 className="font-display text-white font-medium text-[clamp(2.5rem,9vw,9rem)] leading-[0.92] md:leading-[0.88] tracking-[-0.04em] md:tracking-[-0.05em]">
          <span style={line1Color ? { color: line1Color } : undefined}>{line1}</span>
          <br />
          <span style={line2Color ? { color: line2Color } : undefined}>{line2}</span>
        </h2>
        <div className="mt-10 md:mt-14 flex justify-center">
          <Magnetic className="sm:inline-flex">
            <Link
              to="/auth"
              className="group inline-flex items-center gap-2 rounded-full bg-ink text-paper pl-7 pr-2 py-2 text-sm md:text-base font-medium shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] hover:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.45)] hover:bg-paper hover:text-ink transition-all"
            >
              <span style={btnColor ? { color: btnColor } : undefined}>{btn}</span>
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-paper text-ink group-hover:bg-ink group-hover:text-paper transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </span>
            </Link>
          </Magnetic>
        </div>
      </motion.div>
    </section>
  );
}

function Footer() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const cols: { h: string; l: { label: string; to: string }[] }[] = [
    { h: "Explore", l: [
      { label: "Discover", to: "/discover" },
      { label: "Events", to: "/events" },
      { label: "Calendar", to: "/calendar" },
      { label: "Neighborhoods", to: "/neighborhoods" },
    ]},
    { h: "Creators", l: [
      { label: "Artists", to: "/artists" },
      { label: "Arts Orgs", to: "/arts-orgs" },
      { label: "Businesses", to: "/businesses" },
      { label: "Groups", to: "/groups" },
    ]},
    { h: "Community", l: [
      { label: "Stories", to: "/stories" },
      { label: "Leaderboard", to: "/leaderboard" },
      { label: "Community Associations", to: "/community-associations" },
    ]},
    { h: "Account", l: signedIn ? [
      { label: "Dashboard", to: "/dashboard" },
      { label: "Settings", to: "/settings" },
      { label: "Notifications", to: "/notifications" },
    ] : [
      { label: "Sign in", to: "/auth" },
      { label: "Sign up", to: "/auth" },
    ]},
    { h: "Legal", l: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
      { label: "Cookie Policy", to: "/cookies" },
    ]},
  ];
  return (
    <footer className="relative bg-ink text-paper px-5 md:px-10 py-14 md:py-16">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-paper/10" />
      <div className="mx-auto max-w-[1400px]">
        <div className="grid grid-cols-2 md:grid-cols-[1.5fr_repeat(5,1fr)] gap-x-6 gap-y-10 md:gap-12 mb-14 md:mb-20">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3">
              <Img src={pbLogo} alt="Planet Baltimore" width={36} height={36} className="w-9 h-9 shrink-0 rounded-md bg-paper object-contain p-0.5" />
              <div className="font-display text-xl md:text-2xl font-extrabold tracking-tight uppercase truncate">Planet Baltimore</div>
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.h} className="min-w-0">
              <div className="text-[10px] md:text-xs uppercase tracking-widest text-paper/50 mb-3 md:mb-4">{c.h}</div>
              <ul className="space-y-2.5 md:space-y-3 text-sm">
                {c.l.map((i) => {
                  const publicRoutes = ["/privacy", "/terms", "/cookies", "/auth"];
                  const needsAuth = !signedIn && !publicRoutes.includes(i.to);
                  return (
                    <li key={i.label}>
                      <Link
                        to={needsAuth ? "/auth" : i.to}
                        onClick={() => {
                          if (needsAuth) {
                            try { sessionStorage.setItem("pb_post_auth_redirect", i.to); } catch { /* ignore */ }
                          }
                        }}
                        className="hover:text-blue transition-colors"
                      >
                        {i.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[clamp(2.75rem,18vw,20rem)] leading-[0.85] md:leading-[0.8] tracking-[-0.05em] md:tracking-[-0.06em] font-medium uppercase break-words"
        >
          Planet Baltimore
        </motion.div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 pt-6 text-xs text-paper/60">
          <div>© {new Date().getFullYear()} Planet Baltimore. All rights reserved.</div>
          <div className="flex flex-wrap gap-4">
            <Link to="/privacy" className="hover:text-paper">Privacy</Link>
            <Link to="/terms" className="hover:text-paper">Terms</Link>
            <Link to="/cookies" className="hover:text-paper">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
