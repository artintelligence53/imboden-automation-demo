"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

/* ============================================================
   IMBODEN – ENTERPRISE HOME (DEMO)
   - Hero video foreground
   - Tour buchen + Rental CTAs
   - Luxury UI, microglow system, sticky mobile CTA
   - No framer-motion dependency
   - Reduced motion support
   - Smart video play/pause on visibility
============================================================ */

/* ============================================================
   CONFIG
============================================================ */

const BRAND = {
  name: "Imboden Bike",
  location: "Lauterbrunnen",
  since: 1995,
  taglineDE: "Premium E-Bike Erlebnisse im Lauterbrunnental.",
  taglineEN: "Premium e-bike experiences in the Lauterbrunnen valley.",
  demoSupport: {
    phone: "+49 171 4178255",
    email: "max@artintelligence.ch",
  },
};

const ASSETS = {
  heroVideo: "/hero-home.mp4", // put into /public
  heroPoster: "/hero-tours.jpg", // fallback image poster
  tourWaterfall: "/tour-waterfall.jpg",
  tourViewpoint: "/tour-viewpoint.jpg",
  rentalHero: "/rental.jpg",
};

type Lang = "de" | "en";

const COPY = {
  de: {
    topline: `${BRAND.name} • seit ${BRAND.since} • ${BRAND.location}`,
    heroH1a: "Premium Bike Experience",
    heroH1b: "Tours & Rentals in Lauterbrunnen",
    heroLead:
      "Seit 1995 stehen wir für Qualität, Sicherheit und unvergessliche E-Bike Erlebnisse im Lauterbrunnental.",
    ctaTours: "Tour buchen",
    ctaRent: "Bike Rental",
    ctaToursSub: "Geführte Premium E-Bike Touren",
    ctaRentSub: "Stunden- & Tagesmiete",
    badgeA: "STRIPE SECURED",
    badgeB: "PREMIUM SERVICE",
    badgeC: "LOCAL EXPERTS",
    sectionProofTitle: "Warum Imboden Bike?",
    sectionProofLead:
      "Enterprise-Style Buchungsflow, faire Verfügbarkeit, No-Show Schutz und eine Experience, die sich nach Premium anfühlt.",
    proof1T: "Sichere Reservierung",
    proof1D: "Zahlung über Stripe. Verbindliche Reservierung, weniger No-Shows.",
    proof2T: "Live Verfügbarkeit",
    proof2D:
      "Verfügbarkeit wird geprüft und transparent angezeigt – final beim Checkout.",
    proof3T: "Lokal seit 1995",
    proof3D:
      "Wissen aus dem Tal. Routen, Sicherheit und Material-Qualität – auf den Punkt.",
    sectionToursTitle: "Top Tours",
    sectionToursLead:
      "Geführte E-Bike Touren mit Premium-Optionen. Ideal für Paare, Freunde & kleine Gruppen.",
    waterfallT: "Waterfall Tour",
    waterfallD:
      "Die ikonischen Wasserfälle – komfortabel mit E-Bike, mit Fotostops und Aussicht.",
    viewpointT: "Viewpoint Tour",
    viewpointD:
      "Panorama-Spots & die beste Aussicht – mit Guide, Timing und Premium-Optionen.",
    sectionRentalTitle: "Bike Rental",
    sectionRentalLead:
      "Schnell buchen. Abholen. Losfahren. Von 1h bis 1 Tag – plus Zubehör.",
    rentalCardT: "Premium Rental Auswahl",
    rentalCardD:
      "E-Bikes, Bikes für Kids, Trailer, Helme & mehr. Transparente Preise.",
    sectionTestimonialsTitle: "Kundenstimmen",
    sectionTestimonialsLead:
      "Was Gäste über die Experience sagen – kurz, ehrlich, premium.",
    faqTitle: "FAQ",
    faqLead:
      "Kurz & klar. Wenn etwas offen bleibt: Concierge kontaktieren.",
    conciergeTitle: "AI Concierge (Demo)",
    conciergeLead:
      "Schnell zum passenden Paket. Fragen? Wir helfen dir sofort – inklusive Upsells & Empfehlung.",
    conciergeCTA: "Concierge öffnen",
    finalCTA: "Jetzt starten",
    footerLegal: "Demo — Imboden Bike Experience. Alle Angaben ohne Gewähr.",
    language: "Sprache",
  },
  en: {
    topline: `${BRAND.name} • since ${BRAND.since} • ${BRAND.location}`,
    heroH1a: "Premium Bike Experience",
    heroH1b: "Tours & Rentals in Lauterbrunnen",
    heroLead:
      "Since 1995 we stand for quality, safety and unforgettable e-bike experiences in the Lauterbrunnen valley.",
    ctaTours: "Book a tour",
    ctaRent: "Bike rental",
    ctaToursSub: "Guided premium e-bike tours",
    ctaRentSub: "Hourly & daily rentals",
    badgeA: "STRIPE SECURED",
    badgeB: "PREMIUM SERVICE",
    badgeC: "LOCAL EXPERTS",
    sectionProofTitle: "Why Imboden Bike?",
    sectionProofLead:
      "Enterprise-grade booking flow, fair availability, no-show protection and a premium-first experience.",
    proof1T: "Secure reservation",
    proof1D: "Stripe payments. Binding reservation, fewer no-shows.",
    proof2T: "Live availability",
    proof2D:
      "Availability is checked and shown transparently — final at checkout.",
    proof3T: "Local since 1995",
    proof3D:
      "Valley expertise. Routes, safety and equipment quality — dialed in.",
    sectionToursTitle: "Top Tours",
    sectionToursLead:
      "Guided e-bike tours with premium options. Perfect for couples, friends and small groups.",
    waterfallT: "Waterfall Tour",
    waterfallD:
      "Iconic waterfalls — easy by e-bike with photo stops and viewpoints.",
    viewpointT: "Viewpoint Tour",
    viewpointD:
      "Panoramic spots & the best views — with guide, timing and premium options.",
    sectionRentalTitle: "Bike Rental",
    sectionRentalLead:
      "Book fast. Pick up. Ride. From 1h to 1 day — plus accessories.",
    rentalCardT: "Premium rental selection",
    rentalCardD:
      "E-bikes, kids bikes, trailers, helmets & more. Transparent pricing.",
    sectionTestimonialsTitle: "Testimonials",
    sectionTestimonialsLead:
      "What guests say — short, honest, premium.",
    faqTitle: "FAQ",
    faqLead:
      "Clear answers. If anything remains: contact concierge.",
    conciergeTitle: "AI Concierge (Demo)",
    conciergeLead:
      "Find the right package fast. Questions? We help instantly — including upsells & recommendations.",
    conciergeCTA: "Open concierge",
    finalCTA: "Start now",
    footerLegal: "Demo — Imboden Bike Experience. Information subject to change.",
    language: "Language",
  },
} as const;

/* ============================================================
   UTILS
============================================================ */

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(!!mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

function safeStopPropagation(e: React.MouseEvent<HTMLElement>) {
  e.stopPropagation();
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/* ============================================================
   SMALL UI PRIMITIVES
============================================================ */

function GlassCard(props: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={props.onClick}
      className={cn(
        "rounded-[28px] border border-white/10 bg-white/[0.04] backdrop-blur-xl",
        "shadow-[0_0_0_1px_rgba(255,255,255,0.02)] overflow-hidden",
        props.onClick ? "cursor-pointer" : "",
        props.className
      )}
    >
      {props.children}
    </div>
  );
}

function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-white/10", className)} />;
}

function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "gold" | "blue" | "emerald";
  className?: string;
}) {
  const toneClass =
    tone === "gold"
      ? "border-amber-200/25 bg-amber-100/10 text-amber-100/80"
      : tone === "blue"
      ? "border-sky-200/20 bg-sky-200/10 text-sky-100/75"
      : tone === "emerald"
      ? "border-emerald-200/20 bg-emerald-200/10 text-emerald-100/75"
      : "border-white/15 bg-white/5 text-white/70";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] tracking-[0.22em] uppercase",
        toneClass,
        className
      )}
    >
      {children}
    </span>
  );
}

function ButtonPrimary({
  href,
  onClick,
  children,
  sub,
  className,
}: {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  sub?: string;
  className?: string;
}) {
  const inner = (
    <div className="flex flex-col">
      <span className="text-lg font-semibold">{children}</span>
      {sub ? <span className="mt-1 text-sm opacity-75">{sub}</span> : null}
    </div>
  );

  const base =
    "group relative rounded-3xl px-8 py-6 border border-white/25 bg-white/10 " +
    "hover:bg-white hover:text-black transition-all duration-300 " +
    "shadow-[0_20px_80px_rgba(255,215,120,0.22)] " +
    "focus:outline-none focus:ring-2 focus:ring-white/30";

  if (href) {
    return (
      <Link href={href} className={cn(base, className)}>
        <span className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,215,120,0.55),rgba(255,255,255,0))]" />
        <span className="relative">{inner}</span>
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cn(base, className)}>
      <span className="pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(70%_80%_at_50%_0%,rgba(255,215,120,0.40),rgba(255,255,255,0))]" />
      <span className="relative">{inner}</span>
    </button>
  );
}

function ButtonSecondary({
  href,
  onClick,
  children,
  sub,
  className,
}: {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  sub?: string;
  className?: string;
}) {
  const inner = (
    <div className="flex flex-col">
      <span className="text-lg font-semibold">{children}</span>
      {sub ? <span className="mt-1 text-sm opacity-70">{sub}</span> : null}
    </div>
  );

  const base =
    "group relative rounded-3xl px-8 py-6 border border-white/20 bg-white/5 " +
    "hover:bg-white hover:text-black transition-all duration-300 " +
    "shadow-[0_20px_80px_rgba(0,0,0,0.45)] " +
    "focus:outline-none focus:ring-2 focus:ring-white/30";

  if (href) {
    return (
      <Link href={href} className={cn(base, className)}>
        <span className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,255,255,0.35),rgba(255,255,255,0))]" />
        <span className="relative">{inner}</span>
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cn(base, className)}>
      <span className="relative">{inner}</span>
    </button>
  );
}

/* ============================================================
   HERO VIDEO CONTROLLER
   - Autoplay is allowed if muted + playsInline
   - On some devices autoplay may still be blocked; we show a tap-to-play chip
   - Pause video when hero not visible to reduce CPU usage
============================================================ */

function useSmartHeroVideo(opts: { enabled: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [canAutoPlay, setCanAutoPlay] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [needsTap, setNeedsTap] = useState<boolean>(false);

  useEffect(() => {
    if (!opts.enabled) return;
    const v = videoRef.current;
    if (!v) return;

    let io: IntersectionObserver | null = null;

    async function tryPlay() {
  const v = videoRef.current;
  if (!v) return;

  try {
    const p = v.play();
    if (p && typeof (p as Promise<void>).then === "function") {
      await p;
    }
    setIsPlaying(true);
    setNeedsTap(false);
  } catch {
    setCanAutoPlay(false);
    setNeedsTap(true);
    setIsPlaying(false);
  }
} 

    // attempt initial play
    tryPlay();

    // Pause/resume based on viewport visibility
    io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          // try to play when visible
          tryPlay();
        } else {
          try {
            v.pause();
            setIsPlaying(false);
          } catch {
            // ignore
          }
        }
      },
      { threshold: 0.25 }
    );

    io.observe(v);

    return () => {
      io?.disconnect();
      io = null;
    };
  }, [opts.enabled]);

  function onUserPlay() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.playsInline = true;
    v
      .play()
      .then(() => {
        setIsPlaying(true);
        setNeedsTap(false);
      })
      .catch(() => {
        setNeedsTap(true);
        setIsPlaying(false);
      });
  }

  return { videoRef, canAutoPlay, isPlaying, needsTap, onUserPlay };
}

/* ============================================================
   PAGE
============================================================ */

export default function HomePage() {
  const reducedMotion = usePrefersReducedMotion();

  const [lang, setLang] = useState<Lang>("de");
  const t = COPY[lang];

  // sticky UI state
  const [navOpen, setNavOpen] = useState(false);

  // micro parallax
  const [parX, setParX] = useState(0);
  const [parY, setParY] = useState(0);

  const smartVideo = useSmartHeroVideo({ enabled: !reducedMotion });

  useEffect(() => {
    if (reducedMotion) return;

    let raf = 0;
    function onMove(e: MouseEvent) {
      // subtle parallax
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setParX(clamp(x, -1, 1));
        setParY(clamp(y, -1, 1));
      });
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
    };
  }, [reducedMotion]);

  const heroTransform = useMemo(() => {
    // only micro-shift
    const tx = parX * 8;
    const ty = parY * 6;
    return `translate3d(${tx}px, ${ty}px, 0)`;
  }, [parX, parY]);

  function scrollToId(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    setNavOpen(false);
  }

  return (
    <main className="relative min-h-screen bg-black text-white overflow-hidden">
      {/* ============================================================
          GLOBAL LUXURY BACKDROP (subtle)
      ============================================================ */}
      <div className="pointer-events-none fixed inset-0 opacity-[0.95]">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(255,255,255,0.08),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(50%_60%_at_0%_10%,rgba(255,215,120,0.10),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(50%_60%_at_100%_35%,rgba(120,180,255,0.08),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.25),rgba(0,0,0,0.75))]" />
      </div>

      {/* ============================================================
          NAVBAR (premium)
      ============================================================ */}
      <header className="relative z-30">
        <div className="mx-auto max-w-7xl px-6 pt-8">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => scrollToId("top")}
              className="group flex items-center gap-3"
              aria-label="Go to top"
            >
              <div className="h-10 w-10 rounded-2xl border border-white/15 bg-white/5 backdrop-blur-xl flex items-center justify-center shadow-[0_18px_60px_rgba(0,0,0,0.45)]">
                <span className="text-sm tracking-[0.18em] text-white/80">IB</span>
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-semibold tracking-tight">{BRAND.name}</div>
                <div className="text-xs text-white/55">
                  {BRAND.location} • {BRAND.since}
                </div>
              </div>
            </button>

            <div className="hidden md:flex items-center gap-2">
              <Pill tone="gold">{t.badgeA}</Pill>
              <Pill tone="neutral">{t.badgeB}</Pill>
              <Pill tone="blue">{t.badgeC}</Pill>
            </div>

            <div className="flex items-center gap-2">
              {/* Language toggle */}
              <div className="hidden sm:flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="text-[11px] tracking-[0.22em] text-white/45 uppercase">
                  {t.language}
                </span>
                <button
                  type="button"
                  onClick={() => setLang("de")}
                  className={cn(
                    "px-3 py-1 rounded-xl text-xs font-semibold transition",
                    lang === "de" ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
                  )}
                >
                  DE
                </button>
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={cn(
                    "px-3 py-1 rounded-xl text-xs font-semibold transition",
                    lang === "en" ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
                  )}
                >
                  EN
                </button>
              </div>

              {/* Desktop nav */}
              <nav className="hidden lg:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollToId("tours")}
                  className="rounded-2xl px-4 py-2 text-sm text-white/70 hover:text-white hover:bg-white/5 transition"
                >
                  Tours
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("rental")}
                  className="rounded-2xl px-4 py-2 text-sm text-white/70 hover:text-white hover:bg-white/5 transition"
                >
                  Rental
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("faq")}
                  className="rounded-2xl px-4 py-2 text-sm text-white/70 hover:text-white hover:bg-white/5 transition"
                >
                  FAQ
                </button>
              </nav>

              {/* Mobile menu */}
              <button
                type="button"
                className="lg:hidden rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10 transition"
                onClick={() => setNavOpen((v) => !v)}
                aria-label="Open menu"
              >
                Menü
              </button>
            </div>
          </div>
        </div>

        {/* Mobile panel */}
        {navOpen && (
          <div className="lg:hidden mx-auto max-w-7xl px-6 pt-3">
            <GlassCard className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-xs tracking-[0.22em] text-white/50 uppercase">
                  Navigation
                </div>
                <button
                  type="button"
                  onClick={() => setNavOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 hover:bg-white/10 transition"
                >
                  Close
                </button>
              </div>

              <Divider className="my-4" />

              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => scrollToId("tours")}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left hover:bg-white/10 transition"
                >
                  Tours
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("rental")}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left hover:bg-white/10 transition"
                >
                  Rental
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("testimonials")}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left hover:bg-white/10 transition"
                >
                  Testimonials
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId("faq")}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left hover:bg-white/10 transition"
                >
                  FAQ
                </button>
              </div>

              <Divider className="my-4" />

              <div className="flex items-center justify-between">
                <div className="text-xs tracking-[0.22em] text-white/50 uppercase">
                  {t.language}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLang("de")}
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-semibold transition",
                      lang === "de" ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
                    )}
                  >
                    DE
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang("en")}
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-semibold transition",
                      lang === "en" ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10"
                    )}
                  >
                    EN
                  </button>
                </div>
              </div>
            </GlassCard>
          </div>
        )}
      </header>

      {/* ============================================================
          HERO (Video foreground)
      ============================================================ */}
      <section id="top" className="relative z-10">
        <div className="relative mt-8">
          {/* Video layer */}
          <div className="absolute inset-0">
            <div className="absolute inset-0 overflow-hidden">
              {/* Video itself */}
              <video
                ref={smartVideo.videoRef}
                src={ASSETS.heroVideo}
                poster={ASSETS.heroPoster}
                autoPlay={!reducedMotion}
                muted
                loop
                playsInline
                preload="auto"
                className="w-full h-full object-cover"
                style={{
                  transform: reducedMotion ? undefined : heroTransform,
                  willChange: reducedMotion ? undefined : "transform",
                }}
              />

              {/* cinematic overlays */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/60 to-black" />
              <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(255,215,120,0.22),rgba(0,0,0,0))]" />
              <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_35%,rgba(120,180,255,0.12),rgba(0,0,0,0))]" />

              {/* luxury sweep */}
              <div className="absolute inset-0 hero-sweep opacity-50" />
            </div>
          </div>

          {/* Content */}
          <div className="relative mx-auto max-w-7xl px-6">
            <div className="min-h-[78vh] flex flex-col justify-center py-16">
              <div className="max-w-3xl">
                <div className="text-xs tracking-[0.5em] text-white/60 uppercase">
                  {t.topline}
                </div>

                <h1 className="mt-6 text-4xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
                  {t.heroH1a}
                  <span className="block text-white/75 mt-4">
                    {t.heroH1b}
                  </span>
                </h1>

                <p className="mt-8 text-lg md:text-xl text-white/70 leading-relaxed max-w-2xl">
                  {t.heroLead}
                </p>

                {/* CTA row */}
                <div className="mt-12 grid gap-6 sm:grid-cols-2 max-w-xl">
                  <ButtonPrimary href="/buchen" sub={t.ctaToursSub}>
                    {t.ctaTours}
                  </ButtonPrimary>
                  <ButtonSecondary href="/rent" sub={t.ctaRentSub}>
                    {t.ctaRent}
                  </ButtonSecondary>
                </div>

                {/* Autoplay helper chip (only when blocked) */}
                {smartVideo.needsTap && !reducedMotion && (
                  <div className="mt-8">
                    <button
                      type="button"
                      onClick={smartVideo.onUserPlay}
                      className="inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-black/40 backdrop-blur-xl px-5 py-3 text-sm text-white/80 hover:bg-black/55 transition"
                    >
                      <span className="h-2 w-2 rounded-full bg-amber-200/80 shadow-[0_0_24px_rgba(255,215,120,0.55)]" />
                      Tippe um das Hero-Video zu starten
                    </button>
                  </div>
                )}

                {/* Trust badges */}
                <div className="mt-10 flex flex-wrap gap-3">
                  <Pill tone="gold">{t.badgeA}</Pill>
                  <Pill tone="neutral">{t.badgeB}</Pill>
                  <Pill tone="blue">{t.badgeC}</Pill>
                </div>

                {/* Scroll hint */}
                <div className="mt-14 flex items-center gap-3 text-xs text-white/50 tracking-[0.22em] uppercase">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5">
                    ↓
                  </span>
                  <span>Scroll</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom edge fade */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black to-transparent" />
        </div>
      </section>

      {/* ============================================================
          PROOF / VALUE PROPS
      ============================================================ */}
      <section className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] items-start">
            <div>
              <div className="text-xs tracking-[0.35em] text-white/50 uppercase">
                Premium System
              </div>
              <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
                {t.sectionProofTitle}
              </h2>
              <p className="mt-4 text-white/65 text-lg leading-relaxed max-w-2xl">
                {t.sectionProofLead}
              </p>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                <GlassCard className="p-6">
                  <Pill tone="gold" className="mb-4">01</Pill>
                  <div className="text-lg font-semibold">{t.proof1T}</div>
                  <div className="mt-2 text-sm text-white/65 leading-relaxed">
                    {t.proof1D}
                  </div>
                </GlassCard>

                <GlassCard className="p-6">
                  <Pill tone="blue" className="mb-4">02</Pill>
                  <div className="text-lg font-semibold">{t.proof2T}</div>
                  <div className="mt-2 text-sm text-white/65 leading-relaxed">
                    {t.proof2D}
                  </div>
                </GlassCard>

                <GlassCard className="p-6">
                  <Pill tone="neutral" className="mb-4">03</Pill>
                  <div className="text-lg font-semibold">{t.proof3T}</div>
                  <div className="mt-2 text-sm text-white/65 leading-relaxed">
                    {t.proof3D}
                  </div>
                </GlassCard>
              </div>
            </div>

            {/* Heritage seal */}
            <GlassCard className="p-8 lg:sticky lg:top-10">
              <div className="flex items-center justify-between">
                <div className="text-xs tracking-[0.25em] text-white/50 uppercase">
                  Heritage
                </div>
                <Pill tone="gold">EST. {BRAND.since}</Pill>
              </div>

              <Divider className="my-6" />

              <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-6">
                <div className="text-5xl font-semibold tracking-tight">
                  {BRAND.since}
                </div>
                <div className="mt-2 text-sm text-white/65 leading-relaxed">
                  {BRAND.name} steht für lokale Expertise, Premium Material und
                  eine Experience, die sich **wirklich** hochwertig anfühlt.
                </div>

                <Divider className="my-6" />

                <div className="text-xs text-white/50 leading-relaxed">
                  Support (Demo):{" "}
                  <span className="text-white/75">{BRAND.demoSupport.phone}</span>{" "}
                  • <span className="text-white/75">{BRAND.demoSupport.email}</span>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ============================================================
          TOURS
      ============================================================ */}
      <section id="tours" className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <div className="text-xs tracking-[0.35em] text-white/50 uppercase">
                Tours
              </div>
              <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
                {t.sectionToursTitle}
              </h2>
              <p className="mt-4 text-white/65 text-lg leading-relaxed max-w-2xl">
                {t.sectionToursLead}
              </p>
            </div>

            <Link
              href="/buchen"
              className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm hover:bg-white/10 transition"
            >
              {t.ctaTours} →
            </Link>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <GlassCard className="overflow-hidden">
              <div className="relative h-[260px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ASSETS.tourWaterfall}
                  alt="Waterfall Tour"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/0" />
                <div className="absolute inset-0 p-7 flex flex-col justify-end">
                  <Pill tone="gold" className="w-fit">Premium Tour</Pill>
                  <div className="mt-3 text-2xl font-semibold">{t.waterfallT}</div>
                  <div className="mt-2 text-sm text-white/70 leading-relaxed max-w-md">
                    {t.waterfallD}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2">
                    <Pill>Guide</Pill>
                    <Pill>Stops</Pill>
                    <Pill tone="emerald">Stripe</Pill>
                  </div>
                </div>
              </div>

              <div className="p-7">
                <div className="grid sm:grid-cols-2 gap-3">
                  <ButtonPrimary href="/buchen" sub="Waterfall auswählen">
                    {t.ctaTours}
                  </ButtonPrimary>
                  <ButtonSecondary href="/buchen" sub="Packages ansehen">
                    Premium
                  </ButtonSecondary>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="overflow-hidden">
              <div className="relative h-[260px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ASSETS.tourViewpoint}
                  alt="Viewpoint Tour"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/0" />
                <div className="absolute inset-0 p-7 flex flex-col justify-end">
                  <Pill tone="blue" className="w-fit">Signature</Pill>
                  <div className="mt-3 text-2xl font-semibold">{t.viewpointT}</div>
                  <div className="mt-2 text-sm text-white/70 leading-relaxed max-w-md">
                    {t.viewpointD}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2">
                    <Pill>Panorama</Pill>
                    <Pill>Timing</Pill>
                    <Pill tone="emerald">Stripe</Pill>
                  </div>
                </div>
              </div>

              <div className="p-7">
                <div className="grid sm:grid-cols-2 gap-3">
                  <ButtonPrimary href="/buchen" sub="Viewpoint auswählen">
                    {t.ctaTours}
                  </ButtonPrimary>
                  <ButtonSecondary href="/buchen" sub="FAQ ansehen">
                    Details
                  </ButtonSecondary>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ============================================================
          RENTAL
      ============================================================ */}
      <section id="rental" className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <div className="text-xs tracking-[0.35em] text-white/50 uppercase">
                Rental
              </div>
              <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
                {t.sectionRentalTitle}
              </h2>
              <p className="mt-4 text-white/65 text-lg leading-relaxed max-w-2xl">
                {t.sectionRentalLead}
              </p>
            </div>

            <Link
              href="/rent"
              className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm hover:bg-white/10 transition"
            >
              {t.ctaRent} →
            </Link>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] items-stretch">
            <GlassCard className="overflow-hidden">
              <div className="relative h-[320px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ASSETS.rentalHero}
                  alt="Rental"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/0" />
                <div className="absolute inset-0 p-7 flex flex-col justify-end">
                  <Pill tone="neutral" className="w-fit">Premium Rental</Pill>
                  <div className="mt-3 text-2xl font-semibold">{t.rentalCardT}</div>
                  <div className="mt-2 text-sm text-white/70 leading-relaxed max-w-xl">
                    {t.rentalCardD}
                  </div>
                </div>
              </div>

              <div className="p-7">
                <div className="grid sm:grid-cols-2 gap-3">
                  <ButtonPrimary href="/rent" sub="Verfügbarkeit prüfen">
                    {t.ctaRent}
                  </ButtonPrimary>
                  <ButtonSecondary href="/rent" sub="Zubehör hinzufügen">
                    Zubehör
                  </ButtonSecondary>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-8">
              <div className="text-xs tracking-[0.25em] text-white/50 uppercase">
                Premium Flow
              </div>
              <h3 className="mt-4 text-2xl font-semibold">Schnell. Klar. Sicher.</h3>
              <p className="mt-3 text-sm text-white/65 leading-relaxed">
                Rental ist im Demo-Build als separater Wizard umgesetzt. Ziel: weniger Drop-off,
                klare Preise, und robuste Schritte.
              </p>

              <Divider className="my-6" />

              <ol className="space-y-3 text-sm text-white/70 leading-relaxed list-decimal list-inside">
                <li>Bike auswählen</li>
                <li>Dauer & Datum festlegen</li>
                <li>Kontaktdaten</li>
                <li>Stripe Checkout (No-Show Schutz)</li>
              </ol>

              <Divider className="my-6" />

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="text-[11px] tracking-[0.22em] text-white/45 uppercase">
                  Demo Contact
                </div>
                <div className="mt-2 text-sm text-white/70">
                  {BRAND.demoSupport.phone}
                </div>
                <div className="mt-1 text-sm text-white/70">
                  {BRAND.demoSupport.email}
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ============================================================
          TESTIMONIALS
      ============================================================ */}
      <section id="testimonials" className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div>
            <div className="text-xs tracking-[0.35em] text-white/50 uppercase">
              Social Proof
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionTestimonialsTitle}
            </h2>
            <p className="mt-4 text-white/65 text-lg leading-relaxed max-w-2xl">
              {t.sectionTestimonialsLead}
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {[
              {
                quote:
                  lang === "de"
                    ? "Super smooth booking. Premium bikes. Best day in Lauterbrunnen."
                    : "Super smooth booking. Premium bikes. Best day in Lauterbrunnen.",
                name: "Sophie, Zürich",
              },
              {
                quote:
                  lang === "de"
                    ? "Tour war perfekt getimed. Aussichtspunkte & Fotos — top Guide."
                    : "Perfectly timed tour. Viewpoints & photos — great guide.",
                name: "Lukas, Basel",
              },
              {
                quote:
                  lang === "de"
                    ? "Stripe checkout macht’s easy. Reservierung war sicher, Pickup ging schnell."
                    : "Stripe checkout makes it easy. Reservation felt secure, pickup was fast.",
                name: "Emily, London",
              },
            ].map((x, i) => (
              <GlassCard key={i} className="p-7">
                <Pill tone={i === 0 ? "gold" : i === 1 ? "blue" : "neutral"} className="mb-5">
                  Verified
                </Pill>
                <div className="text-sm text-white/75 leading-relaxed">
                  “{x.quote}”
                </div>
                <Divider className="my-5" />
                <div className="text-sm font-semibold">{x.name}</div>
                <div className="text-xs text-white/50 mt-1">5.0 • Premium Experience</div>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================
          FAQ
      ============================================================ */}
      <section id="faq" className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <div className="text-xs tracking-[0.35em] text-white/50 uppercase">
                FAQ
              </div>
              <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
                {t.faqTitle}
              </h2>
              <p className="mt-4 text-white/65 text-lg leading-relaxed max-w-2xl">
                {t.faqLead}
              </p>
            </div>

            <button
              type="button"
              onClick={() => scrollToId("concierge")}
              className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm hover:bg-white/10 transition"
            >
              {t.conciergeCTA} →
            </button>
          </div>

          <div className="mt-10 grid gap-4">
            <FaqItem
              q={lang === "de" ? "Muss ich online zahlen?" : "Do I have to pay online?"}
              a={
                lang === "de"
                  ? "Für Touren/Rental in der Demo: Ja (Stripe). Das schützt vor No-Shows und sichert die Reservation."
                  : "In the demo: yes (Stripe). It prevents no-shows and secures your reservation."
              }
            />
            <FaqItem
              q={lang === "de" ? "Kann ich umbuchen?" : "Can I reschedule?"}
              a={
                lang === "de"
                  ? "In der Demo-Logik: meistens bis 24h vorher möglich. Details hängen von Saison/Verfügbarkeit ab."
                  : "In the demo logic: usually up to 24h before. Details depend on season and availability."
              }
            />
            <FaqItem
              q={lang === "de" ? "Welche Tage sind verfügbar?" : "Which days are available?"}
              a={
                lang === "de"
                  ? "Tours haben definierte Slots (z.B. Mi/Sa/So). Rental ist flexibler. Die Seite zeigt verfügbare Optionen."
                  : "Tours have defined slots (e.g., Wed/Sat/Sun). Rentals are more flexible. The UI shows available options."
              }
            />
          </div>
        </div>
      </section>

      {/* ============================================================
          CONCIERGE CTA (Demo)
      ============================================================ */}
      <section id="concierge" className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <GlassCard className="p-10">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div>
                <div className="text-xs tracking-[0.35em] text-white/50 uppercase">
                  Concierge
                </div>
                <h2 className="mt-4 text-3xl md:text-4xl font-semibold tracking-tight">
                  {t.conciergeTitle}
                </h2>
                <p className="mt-4 text-white/65 text-lg leading-relaxed max-w-2xl">
                  {t.conciergeLead}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Pill tone="gold">Upsell</Pill>
                  <Pill tone="blue">Fast answers</Pill>
                  <Pill tone="emerald">Conversion</Pill>
                </div>
              </div>

              <div className="w-full lg:w-[380px]">
                <ButtonPrimary
                  onClick={() => {
                    alert("Concierge Demo: Hier würdest du dein Chat-Widget öffnen.");
                  }}
                  sub="(Demo Placeholder)"
                  className="w-full"
                >
                  {t.conciergeCTA}
                </ButtonPrimary>

                <div className="mt-4 text-xs text-white/50 leading-relaxed">
                  Tipp: Im echten Build platzieren wir das Concierge-Widget persistent als Floating Button.
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      {/* ============================================================
          FOOTER
      ============================================================ */}
      <footer className="relative z-10">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <Divider className="mb-10" />
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <div className="text-lg font-semibold">{BRAND.name}</div>
              <div className="mt-2 text-sm text-white/60 leading-relaxed max-w-xl">
                {lang === "de"
                  ? "Demo-Homepage für Enterprise-Bookingflows (Tours & Rental) inklusive Stripe-Checkout."
                  : "Demo homepage for enterprise booking flows (tours & rentals) including Stripe checkout."}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Pill tone="gold">{t.badgeA}</Pill>
                <Pill>{t.badgeB}</Pill>
                <Pill tone="blue">{t.badgeC}</Pill>
              </div>

              <div className="mt-8 text-xs text-white/45">
                {t.footerLegal}
              </div>
            </div>

            <div>
              <div className="text-xs tracking-[0.22em] text-white/45 uppercase">
                Demo Support
              </div>
              <div className="mt-4 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <div className="text-sm text-white/70">
                  Phone:{" "}
                  <span className="text-white/85 font-semibold">
                    {BRAND.demoSupport.phone}
                  </span>
                </div>
                <div className="mt-2 text-sm text-white/70">
                  Email:{" "}
                  <span className="text-white/85 font-semibold">
                    {BRAND.demoSupport.email}
                  </span>
                </div>

                <Divider className="my-6" />

                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/buchen"
                    className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 hover:bg-white/10 transition"
                  >
                    <div className="text-sm font-semibold">{t.ctaTours}</div>
                    <div className="mt-1 text-xs text-white/60">Wizard Flow</div>
                  </Link>

                  <Link
                    href="/rent"
                    className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 hover:bg-white/10 transition"
                  >
                    <div className="text-sm font-semibold">{t.ctaRent}</div>
                    <div className="mt-1 text-xs text-white/60">Wizard Flow</div>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 text-xs text-white/35">
            © {new Date().getFullYear()} {BRAND.name}. {BRAND.location}.
          </div>
        </div>
      </footer>

      {/* ============================================================
          STICKY MOBILE CTA BAR
      ============================================================ */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/70 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] tracking-[0.22em] text-white/45 uppercase">
              {BRAND.name}
            </div>
            <div className="text-sm font-semibold text-white/85 truncate">
              Tours & Rentals • {BRAND.location}
            </div>
          </div>

          <div className="flex gap-2">
            <Link
              href="/buchen"
              className="rounded-2xl bg-white text-black px-4 py-3 text-sm font-semibold shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
            >
              Tour
            </Link>
            <Link
              href="/rent"
              className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white/85"
            >
              Rental
            </Link>
          </div>
        </div>
      </div>

      {/* Spacer for sticky bar */}
      <div className="sm:hidden h-24" />

      {/* ============================================================
          GLOBAL STYLES (microglow system)
      ============================================================ */}
      <style jsx global>{`
        .hero-sweep {
          background: linear-gradient(
            110deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 215, 120, 0.12) 30%,
            rgba(255, 255, 255, 0) 60%
          );
          transform: translateX(-40%);
          animation: heroSweep 7.5s ease-in-out infinite;
          mix-blend-mode: screen;
        }
        @keyframes heroSweep {
          0% {
            transform: translateX(-50%);
            opacity: 0.35;
          }
          45% {
            transform: translateX(0%);
            opacity: 0.55;
          }
          100% {
            transform: translateX(45%);
            opacity: 0.35;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-sweep {
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}

/* ============================================================
   FAQ ITEM (client-only)
============================================================ */

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <GlassCard
      className="p-6"
      onClick={() => setOpen((v) => !v)}
    >
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-sm font-semibold">{q}</div>
          {open ? (
            <div className="mt-3 text-sm text-white/65 leading-relaxed">
              {a}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={(e: React.MouseEvent<HTMLButtonElement>) => safeStopPropagation(e)}
          className="shrink-0 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70"
          aria-label="Toggle"
        >
          {open ? "—" : "+"}
        </button>
      </div>
    </GlassCard>
  );
}