"use client";

/* ========================================================================
   Imboden Bike – Ultra Upgrade Homepage (Enterprise / Cinematic / Modern)
   File: src/app/page.tsx

   ✅ Goals
   - Ultra-premium Apple-like UI
   - Cinematic hero video (5s loop)
   - High-conversion layout: trust, value, testimonials, pricing teasers, FAQ
   - Smooth transitions + motion system (Framer Motion)
   - Gold microglow highlights + luxury gradients
   - Sticky mobile conversion bar
   - DE/EN toggle (client-side, no routing needed)
   - AI Concierge teaser (placeholder)
   - Clean, production-safe code: no experimental hacks, no fragile patterns

   ⚠️ Assets you should add to /public:
   - /hero-home.mp4  (5s loop)
   - /gallery/1.jpg ... /gallery/6.jpg (optional)
   - /logo-mark.svg (optional)
   - /bg-noise.png (optional)

   NOTE:
   If you don't have images, keep Image components but set to placeholders or remove.
   ======================================================================== */

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

/* ========================================================================
   CONFIG
   ======================================================================== */

const HERO_VIDEO = "/hero-home.mp4"; // Put your 5s video in /public
const BRAND = {
  name: "Imboden Bike",
  location: "Lauterbrunnen",
  since: 1995,
};

// In earlier memory you used demo contacts; on real homepage you likely want real Imboden.
// Keep as real; if you want demo mode, switch to your demo details.
const CONTACT = {
  phoneDisplay: "+41 79 000 00 00",
  email: "info@imbodenbike.ch",
  whatsappPrefill: "https://wa.me/41790000000?text=Hi%20Imboden%20Bike%20-%20Ich%20m%C3%B6chte%20buchen.",
};

type Lang = "de" | "en";

const COPY = {
  de: {
    topPill: "PREMIUM • VERIFIED • STRIPE SECURED",
    heroEyebrow: "Premium Bike Experience",
    heroTitle1: "E-Bike Tours & Rentals",
    heroTitle2: "in Lauterbrunnen",
    heroSub:
      "Seit 1995: Premium Bikes, lokale Guides, kompromisslose Sicherheit – für das ultimative Lauterbrunnental-Erlebnis.",
    ctaPrimary: "Tour buchen",
    ctaPrimarySub: "Waterfall & Viewpoint",
    ctaSecondary: "Bike Rental",
    ctaSecondarySub: "Stunden- & Tagesmiete",
    trust1: "Sofortige Bestätigung",
    trust2: "Stripe gesichert",
    trust3: "Premium Equipment",
    trust4: "Lokale Expertise",
    sectionWhy: "Warum Imboden Bike?",
    whySub:
      "Wir kombinieren Premium-Equipment, lokale Expertise und enterprise-level Organisation – damit dein Tag reibungslos wird.",
    whyA: "Premium Bikes",
    whyATxt: "Neueste E-Bike Generation mit maximaler Reichweite & Komfort.",
    whyB: "Lokale Guides",
    whyBTxt: "Insiderwissen, sichere Routen, Fotospots & Wetter-Know-how.",
    whyC: "Sichere Zahlung",
    whyCTxt: "Stripe Checkout – transparent, schnell, zuverlässig.",
    sectionTours: "Geführte Touren",
    toursSub:
      "Cinematic Routen, perfekte Aussichtspunkte – geführt von Profis, die Lauterbrunnen kennen.",
    tour1: "Waterfall Tour",
    tour1Txt: "Ikonische Wasserfälle, Valley-Views, Premium Fotostops.",
    tour2: "Viewpoint Tour",
    tour2Txt: "Die besten Aussichtspunkte – ruhig, spektakulär, unvergesslich.",
    tourMeta1: "Dauer",
    tourMeta2: "Level",
    tourMeta3: "Highlights",
    sectionRental: "Bike Rental",
    rentalSub:
      "Flexibel mieten – perfekt für spontane Ausfahrten, Familien oder Tagesrouten.",
    rentalCard1: "E-Bike Premium",
    rentalCard1Txt: "Max. Komfort, starke Reichweite, ideal für Höhenmeter.",
    rentalCard2: "City / Trekking",
    rentalCard2Txt: "Leicht, unkompliziert, perfekt für Dorf & kurze Runden.",
    rentalCard3: "Kids / Trailer",
    rentalCard3Txt: "Familien-Setup: Kinderbike, Anhänger, extra Sicherheit.",
    sectionGallery: "Einblicke",
    sectionTestimonials: "Was Gäste sagen",
    t1: "Unvergessliche Tour. Der Guide wusste genau, wo das Licht perfekt war.",
    t1n: "Anna M.",
    t2: "Super smooth: Buchung, Zahlung, Abholung – alles premium organisiert.",
    t2n: "David K.",
    t3: "Die Bikes waren top. Sehr hochwertig. Würde sofort wieder buchen.",
    t3n: "Sophie R.",
    sectionFAQ: "FAQ",
    faq1q: "Wie läuft die Buchung ab?",
    faq1a:
      "Du wählst Tour oder Rental, Datum & Details. Danach Checkout (Stripe) – du erhältst sofort eine Bestätigung.",
    faq2q: "Kann ich spontan vorbeikommen?",
    faq2a:
      "Ja – aber in Peak-Zeiten empfehlen wir Buchung. Spontan hängt von Verfügbarkeit ab.",
    faq3q: "Was passiert bei schlechtem Wetter?",
    faq3a:
      "Je nach Bedingungen bieten wir Alternativen oder Umbuchung an. Sicherheit steht immer an erster Stelle.",
    faq4q: "Welche Sprachen bietet ihr an?",
    faq4a:
      "In der Regel Deutsch & Englisch. Für andere Sprachen: bitte kurz anfragen.",
    sectionFinalCtaTitle: "Bereit für dein Abenteuer?",
    sectionFinalCtaSub:
      "Tour buchen oder Rental starten – in wenigen Minuten. Premium Experience, zero stress.",
    finalCta: "Jetzt starten",
    conciergeTitle: "AI Concierge (Demo)",
    conciergeSub:
      "In Kürze: Sofortige Antworten zu Touren, Verfügbarkeit, Upsells & Add-ons direkt auf der Website.",
    footerLegal: "©",
    footerNote: "Premium • Local • Secure",
    navTours: "Touren",
    navRental: "Rental",
    navWhy: "Warum",
    navFAQ: "FAQ",
    navBook: "Buchen",
    navCall: "Anrufen",
    navMail: "E-Mail",
    langLabel: "Sprache",
  },
  en: {
    topPill: "PREMIUM • VERIFIED • STRIPE SECURED",
    heroEyebrow: "Premium Bike Experience",
    heroTitle1: "E-Bike Tours & Rentals",
    heroTitle2: "in Lauterbrunnen",
    heroSub:
      "Since 1995: premium bikes, local guides, uncompromising safety — for the ultimate Lauterbrunnen Valley experience.",
    ctaPrimary: "Book a tour",
    ctaPrimarySub: "Waterfall & Viewpoint",
    ctaSecondary: "Bike rental",
    ctaSecondarySub: "Hourly & daily rental",
    trust1: "Instant confirmation",
    trust2: "Stripe secured",
    trust3: "Premium equipment",
    trust4: "Local expertise",
    sectionWhy: "Why Imboden Bike?",
    whySub:
      "We combine premium equipment, local expertise and enterprise-level operations — so your day runs smooth.",
    whyA: "Premium bikes",
    whyATxt: "Latest e-bikes with maximum range, comfort and reliability.",
    whyB: "Local guides",
    whyBTxt: "Insider routes, safe lines, photo spots and weather know-how.",
    whyC: "Secure checkout",
    whyCTxt: "Stripe checkout — transparent, fast and reliable.",
    sectionTours: "Guided tours",
    toursSub:
      "Cinematic routes and iconic viewpoints — guided by pros who know Lauterbrunnen.",
    tour1: "Waterfall tour",
    tour1Txt: "Iconic waterfalls, valley views, premium photo stops.",
    tour2: "Viewpoint tour",
    tour2Txt: "Best viewpoints — calm, spectacular, unforgettable.",
    tourMeta1: "Duration",
    tourMeta2: "Level",
    tourMeta3: "Highlights",
    sectionRental: "Bike rental",
    rentalSub:
      "Rent flexibly — perfect for spontaneous rides, families or full-day routes.",
    rentalCard1: "Premium e-bike",
    rentalCard1Txt: "Maximum comfort, strong range, ideal for elevation gain.",
    rentalCard2: "City / trekking",
    rentalCard2Txt: "Lightweight, easy, perfect for village & short loops.",
    rentalCard3: "Kids / trailer",
    rentalCard3Txt: "Family setup: kids bike, trailer, extra safety.",
    sectionGallery: "Gallery",
    sectionTestimonials: "What guests say",
    t1: "Unforgettable tour. The guide knew exactly where the light was perfect.",
    t1n: "Anna M.",
    t2: "Super smooth: booking, payment, pickup — premium operations.",
    t2n: "David K.",
    t3: "Bikes were top-tier. Very high quality. Would book again instantly.",
    t3n: "Sophie R.",
    sectionFAQ: "FAQ",
    faq1q: "How does booking work?",
    faq1a:
      "Choose tour or rental, date & details. Then Stripe checkout — you get instant confirmation.",
    faq2q: "Can I walk in?",
    faq2a:
      "Yes — but during peak times we recommend booking. Walk-ins depend on availability.",
    faq3q: "What about bad weather?",
    faq3a:
      "Depending on conditions we offer alternatives or rescheduling. Safety always comes first.",
    faq4q: "Which languages do you offer?",
    faq4a:
      "Typically German & English. For other languages: please ask.",
    sectionFinalCtaTitle: "Ready for your adventure?",
    sectionFinalCtaSub:
      "Book a tour or start a rental — in minutes. Premium experience, zero stress.",
    finalCta: "Get started",
    conciergeTitle: "AI Concierge (Demo)",
    conciergeSub:
      "Coming soon: instant answers about tours, availability, upsells & add-ons directly on the website.",
    footerLegal: "©",
    footerNote: "Premium • Local • Secure",
    navTours: "Tours",
    navRental: "Rental",
    navWhy: "Why",
    navFAQ: "FAQ",
    navBook: "Book",
    navCall: "Call",
    navMail: "Email",
    langLabel: "Language",
  },
} as const;

const TOUR_CARDS = [
  {
    id: "waterfall",
    durationDE: "ca. 3h",
    durationEN: "≈ 3h",
    levelDE: "Easy–Moderate",
    levelEN: "Easy–Moderate",
    highlightsDE: "Wasserfälle • Valley Views • Fotostops",
    highlightsEN: "Waterfalls • Valley views • Photo stops",
    image: "/gallery/1.jpg",
  },
  {
    id: "viewpoint",
    durationDE: "ca. 3h",
    durationEN: "≈ 3h",
    levelDE: "Moderate",
    levelEN: "Moderate",
    highlightsDE: "Top Viewpoints • Premium Route • Sunset Option",
    highlightsEN: "Top viewpoints • Premium route • Sunset option",
    image: "/gallery/2.jpg",
  },
] as const;

const RENTAL_CARDS = [
  {
    id: "ebike",
    image: "/gallery/3.jpg",
  },
  {
    id: "city",
    image: "/gallery/4.jpg",
  },
  {
    id: "kids",
    image: "/gallery/5.jpg",
  },
] as const;

const GALLERY = [
  "/gallery/1.jpg",
  "/gallery/2.jpg",
  "/gallery/3.jpg",
  "/gallery/4.jpg",
  "/gallery/5.jpg",
  "/gallery/6.jpg",
] as const;

/* ========================================================================
   UTILS
   ======================================================================== */

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function useScrollY() {
  const [y, setY] = useState(0);
  useEffect(() => {
    const onScroll = () => setY(window.scrollY || 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return y;
}

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/* ========================================================================
   ANIMATION SYSTEM
   ======================================================================== */

const easePremium: [number, number, number, number] = [0.16, 1, 0.3, 1];

function fadeUp(delay = 0) {
  return {
    initial: { opacity: 0, y: 18, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.75, ease: easePremium, delay } },
    exit: { opacity: 0, y: 10, filter: "blur(8px)", transition: { duration: 0.3 } },
  } as const;
}

function fadeIn(delay = 0) {
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.8, ease: easePremium, delay } },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  } as const;
}

function scaleIn(delay = 0) {
  return {
    initial: { opacity: 0, scale: 0.96, filter: "blur(10px)" },
    animate: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.75, ease: easePremium, delay } },
    exit: { opacity: 0, scale: 0.98, transition: { duration: 0.2 } },
  } as const;
}

function staggerContainer(delayChildren = 0.15) {
  return {
    initial: {},
    animate: {
      transition: {
        staggerChildren: 0.08,
        delayChildren,
      },
    },
  } as const;
}

/* ========================================================================
   PAGE
   ======================================================================== */

export default function HomePage() {
  const mounted = useMounted();
  const reduceMotion = useReducedMotion();
  const y = useScrollY();

  // Language toggle (client-side)
  const [lang, setLang] = useState<Lang>("de");

  // Navbar style changes
  const navSolid = y > 40;

  const t = COPY[lang];

  // Smooth anchor navigation
  const sections = useMemo(
    () => ({
      tours: "tours",
      rental: "rental",
      why: "why",
      faq: "faq",
      top: "top",
    }),
    []
  );

  function scrollToId(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Demo: floating concierge
  const [conciergeOpen, setConciergeOpen] = useState(false);

  return (
    <main className="relative min-h-screen bg-black text-white overflow-hidden">
      {/* ====================================================================
         BACKGROUND LAYERS (GLOBAL)
         ==================================================================== */}
      <div className="pointer-events-none fixed inset-0">
        {/* Soft radial lights */}
        <div className="absolute inset-0 bg-[radial-gradient(85%_60%_at_50%_0%,rgba(255,255,255,0.10),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_0%_20%,rgba(255,210,120,0.14),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(55%_55%_at_100%_35%,rgba(120,180,255,0.10),rgba(0,0,0,0))]" />
        {/* Optional subtle noise */}
        <div className="absolute inset-0 opacity-[0.05] bg-[url('/bg-noise.png')]" />
      </div>

      {/* ====================================================================
         NAVBAR (STICKY)
         ==================================================================== */}
      <div
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all",
          navSolid ? "backdrop-blur-xl bg-black/65 border-b border-white/10" : "bg-transparent"
        )}
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Brand */}
            <button
              type="button"
              onClick={() => scrollToId(sections.top)}
              className="flex items-center gap-3"
              aria-label="Go to top"
            >
              {/* Optional logo mark */}
              <div className="relative h-9 w-9 rounded-2xl border border-white/12 bg-white/5 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_0%,rgba(255,215,120,0.35),rgba(255,255,255,0))]" />
                <div className="absolute inset-0 flex items-center justify-center text-xs tracking-[0.28em] text-white/80">
                  IB
                </div>
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight">{BRAND.name}</div>
                <div className="text-[11px] text-white/55 tracking-[0.22em]">
                  {BRAND.location.toUpperCase()}
                </div>
              </div>
            </button>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-2">
              <NavLink onClick={() => scrollToId(sections.tours)} label={t.navTours} />
              <NavLink onClick={() => scrollToId(sections.rental)} label={t.navRental} />
              <NavLink onClick={() => scrollToId(sections.why)} label={t.navWhy} />
              <NavLink onClick={() => scrollToId(sections.faq)} label={t.navFAQ} />
              <div className="w-px h-6 bg-white/10 mx-2" />
              <LangToggle lang={lang} setLang={setLang} label={t.langLabel} />
              <div className="w-px h-6 bg-white/10 mx-2" />
              <a
                href={`tel:${CONTACT.phoneDisplay.replace(/\s/g, "")}`}
                className="text-[12px] px-3 py-2 rounded-full border border-white/12 bg-white/5 hover:bg-white/10 transition text-white/80"
              >
                {t.navCall}
              </a>
              <a
                href={`mailto:${CONTACT.email}`}
                className="text-[12px] px-3 py-2 rounded-full border border-white/12 bg-white/5 hover:bg-white/10 transition text-white/80"
              >
                {t.navMail}
              </a>
              <Link
                href="/buchen"
                className="ml-2 text-[12px] px-4 py-2 rounded-full bg-white text-black font-semibold hover:scale-[1.02] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
              >
                {t.navBook}
              </Link>
            </div>

            {/* Mobile actions */}
            <div className="md:hidden flex items-center gap-2">
              <LangToggle lang={lang} setLang={setLang} label={t.langLabel} compact />
              <Link
                href="/buchen"
                className="text-[12px] px-4 py-2 rounded-full bg-white text-black font-semibold transition"
              >
                {t.navBook}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
         HERO (VIDEO + CINEMATIC CONTENT)
         ==================================================================== */}
      <section id={sections.top} className="relative min-h-[100svh] w-full overflow-hidden">
        {/* Video layer */}
        <div className="absolute inset-0">
          <video
            src={HERO_VIDEO}
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
          {/* Hero overlay gradients */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/65 to-black" />
          <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,215,120,0.25),rgba(0,0,0,0))]" />
          <div className="absolute inset-0 bg-[radial-gradient(50%_50%_at_80%_35%,rgba(120,180,255,0.18),rgba(0,0,0,0))]" />
        </div>

        {/* Hero content */}
        <div className="relative z-10 pt-28 pb-16">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-12 items-start">
              {/* Left hero stack */}
              <motion.div
                {...(reduceMotion ? {} : fadeUp(0.05))}
                className="max-w-2xl"
              >
                <div className="inline-flex items-center gap-3 rounded-full border border-white/12 bg-white/5 px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                  <span className="text-[11px] tracking-[0.28em] text-white/70">
                    {BRAND.name.toUpperCase()} • {t.topPill}
                  </span>
                </div>

                <div className="mt-8 text-xs tracking-[0.34em] text-white/60 uppercase">
                  {t.heroEyebrow}
                </div>

                <h1 className="mt-4 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.03]">
                  <span className="block">{t.heroTitle1}</span>
                  <span className="block text-white/75 mt-3">{t.heroTitle2}</span>
                </h1>

                <p className="mt-7 text-lg md:text-xl text-white/70 leading-relaxed">
                  {t.heroSub}
                </p>

                {/* CTA row */}
                <motion.div
                  variants={staggerContainer(0.25)}
                  initial="initial"
                  animate="animate"
                  className="mt-10 grid sm:grid-cols-2 gap-4 max-w-xl"
                >
                  <motion.div variants={scaleIn(0.02)}>
                    <LuxuryCTA
                      href="/buchen"
                      title={t.ctaPrimary}
                      subtitle={t.ctaPrimarySub}
                      tone="primary"
                    />
                  </motion.div>

                  <motion.div variants={scaleIn(0.08)}>
                    <LuxuryCTA
                      href="/rent"
                      title={t.ctaSecondary}
                      subtitle={t.ctaSecondarySub}
                      tone="secondary"
                    />
                  </motion.div>
                </motion.div>

                {/* Trust strip */}
                <motion.div
                  {...(reduceMotion ? {} : fadeUp(0.18))}
                  className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3"
                >
                  <TrustChip label={t.trust1} />
                  <TrustChip label={t.trust2} />
                  <TrustChip label={t.trust3} />
                  <TrustChip label={t.trust4} />
                </motion.div>

                {/* Quick contact / WhatsApp */}
                <motion.div
                  {...(reduceMotion ? {} : fadeUp(0.25))}
                  className="mt-10 flex flex-wrap items-center gap-3"
                >
                  <a
                    href={CONTACT.whatsappPrefill}
                    className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/5 px-4 py-2 text-[12px] text-white/80 hover:bg-white/10 transition"
                  >
                    WhatsApp
                  </a>

                  <a
                    href={`tel:${CONTACT.phoneDisplay.replace(/\s/g, "")}`}
                    className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/5 px-4 py-2 text-[12px] text-white/80 hover:bg-white/10 transition"
                  >
                    {CONTACT.phoneDisplay}
                  </a>

                  <a
                    href={`mailto:${CONTACT.email}`}
                    className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/5 px-4 py-2 text-[12px] text-white/80 hover:bg-white/10 transition"
                  >
                    {CONTACT.email}
                  </a>

                  <button
                    type="button"
                    onClick={() => setConciergeOpen(true)}
                    className="inline-flex items-center justify-center rounded-full border border-amber-300/20 bg-amber-200/10 px-4 py-2 text-[12px] text-amber-50/90 hover:bg-amber-200/15 transition"
                  >
                    {t.conciergeTitle}
                  </button>
                </motion.div>
              </motion.div>

              {/* Right: hero highlight card */}
              <motion.div
                {...(reduceMotion ? {} : scaleIn(0.18))}
                className="relative"
              >
                <GlassCard className="p-6 md:p-7 overflow-hidden">
                  <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(80%_70%_at_50%_0%,rgba(255,215,120,0.18),rgba(255,255,255,0))]" />
                  <div className="relative">
                    <div className="text-[11px] tracking-[0.28em] text-white/55">
                      {BRAND.name.toUpperCase()} • EST. {BRAND.since}
                    </div>

                    <div className="mt-4 text-2xl font-semibold tracking-tight">
                      {lang === "de" ? "Live Buchungssystem (Demo)" : "Live booking system (Demo)"}
                    </div>

                    <p className="mt-3 text-sm text-white/65 leading-relaxed">
                      {lang === "de"
                        ? "Dieses Setup ist enterprise-ready: Premium UI, Stripe Checkout, Verfügbarkeits-Checks & Flow-Optimierung."
                        : "Enterprise-ready setup: premium UI, Stripe checkout, availability checks and conversion-optimized flow."}
                    </p>

                    <div className="mt-6 grid gap-3">
                      <MiniStat
                        label={lang === "de" ? "Erfahrung" : "Experience"}
                        value={`${BRAND.since} → ${new Date().getFullYear()}`}
                      />
                      <MiniStat
                        label={lang === "de" ? "Zahlung" : "Payments"}
                        value="Stripe Checkout"
                      />
                      <MiniStat
                        label={lang === "de" ? "Buchung" : "Booking"}
                        value={lang === "de" ? "Sofortbestätigung" : "Instant confirmation"}
                      />
                    </div>

                    <div className="mt-7 grid grid-cols-2 gap-3">
                      <Link
                        href="/buchen"
                        className="rounded-2xl bg-white text-black px-4 py-3 font-semibold text-center hover:scale-[1.01] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
                      >
                        {lang === "de" ? "Tour starten" : "Start tour"}
                      </Link>
                      <Link
                        href="/rent"
                        className="rounded-2xl border border-white/12 bg-white/5 px-4 py-3 font-semibold text-center hover:bg-white/10 transition"
                      >
                        {lang === "de" ? "Rental starten" : "Start rental"}
                      </Link>
                    </div>
                  </div>
                </GlassCard>

                <div className="mt-5 text-xs text-white/45 leading-relaxed">
                  {lang === "de"
                    ? "Hinweis: Für echte Imboden Produktion bitte Kontakt/Assets finalisieren."
                    : "Note: For production, finalize real contact and assets."}
                </div>
              </motion.div>
            </div>

            {/* Scroll hint */}
            <div className="mt-16 flex justify-center">
              <button
                type="button"
                onClick={() => scrollToId(sections.tours)}
                className="group inline-flex items-center gap-3 text-[12px] text-white/60 hover:text-white/80 transition"
              >
                <span className="rounded-full border border-white/12 bg-white/5 px-4 py-2">
                  {lang === "de" ? "Scroll" : "Scroll"}
                </span>
                <span className="h-10 w-6 rounded-full border border-white/12 bg-white/5 flex items-start justify-center p-1">
                  <span className="h-2 w-2 rounded-full bg-white/50 group-hover:bg-white/70 transition mt-1 animate-bounce" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
         TOURS SECTION
         ==================================================================== */}
      <section id={sections.tours} className="relative py-24">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div {...(reduceMotion ? {} : fadeUp(0.05))} className="max-w-2xl">
            <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
              {lang === "de" ? "Tours" : "Tours"}
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionTours}
            </h2>
            <p className="mt-5 text-white/70 leading-relaxed text-lg">
              {t.toursSub}
            </p>
          </motion.div>

          <div className="mt-14 grid lg:grid-cols-2 gap-6">
            {TOUR_CARDS.map((c, idx) => (
              <motion.div
                key={c.id}
                {...(reduceMotion ? {} : scaleIn(0.08 + idx * 0.06))}
              >
                <TourCard
                  lang={lang}
                  title={c.id === "waterfall" ? t.tour1 : t.tour2}
                  text={c.id === "waterfall" ? t.tour1Txt : t.tour2Txt}
                  duration={lang === "de" ? c.durationDE : c.durationEN}
                  level={lang === "de" ? c.levelDE : c.levelEN}
                  highlights={lang === "de" ? c.highlightsDE : c.highlightsEN}
                  meta1={t.tourMeta1}
                  meta2={t.tourMeta2}
                  meta3={t.tourMeta3}
                  image={c.image}
                  cta={t.ctaPrimary}
                  href="/buchen"
                />
              </motion.div>
            ))}
          </div>

          {/* Tours micro-cta */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <div>
              <div className="text-sm font-semibold text-white/90">
                {lang === "de"
                  ? "Sichere dir die besten Slots – Peak Zeiten sind schnell ausgebucht."
                  : "Secure the best slots — peak times sell out quickly."}
              </div>
              <div className="mt-1 text-sm text-white/60">
                {lang === "de"
                  ? "Stripe Checkout, sofortige Bestätigung, Premium Ablauf."
                  : "Stripe checkout, instant confirmation, premium experience."}
              </div>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Link
                href="/buchen"
                className="w-full sm:w-auto rounded-2xl bg-white text-black px-6 py-3 font-semibold text-center hover:scale-[1.01] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
              >
                {lang === "de" ? "Tour buchen" : "Book tour"}
              </Link>
              <button
                type="button"
                onClick={() => setConciergeOpen(true)}
                className="w-full sm:w-auto rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold hover:bg-white/10 transition"
              >
                {lang === "de" ? "Frage stellen" : "Ask a question"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
         RENTAL SECTION
         ==================================================================== */}
      <section id={sections.rental} className="relative py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div {...(reduceMotion ? {} : fadeUp(0.05))} className="max-w-2xl">
            <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
              {lang === "de" ? "Rental" : "Rental"}
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionRental}
            </h2>
            <p className="mt-5 text-white/70 leading-relaxed text-lg">
              {t.rentalSub}
            </p>
          </motion.div>

          <div className="mt-14 grid md:grid-cols-3 gap-6">
            <motion.div {...(reduceMotion ? {} : scaleIn(0.08))}>
              <RentalCard
                title={t.rentalCard1}
                text={t.rentalCard1Txt}
                image={RENTAL_CARDS[0].image}
                href="/rent"
                badge={lang === "de" ? "Best choice" : "Best choice"}
              />
            </motion.div>
            <motion.div {...(reduceMotion ? {} : scaleIn(0.12))}>
              <RentalCard
                title={t.rentalCard2}
                text={t.rentalCard2Txt}
                image={RENTAL_CARDS[1].image}
                href="/rent"
                badge={lang === "de" ? "Easy" : "Easy"}
              />
            </motion.div>
            <motion.div {...(reduceMotion ? {} : scaleIn(0.16))}>
              <RentalCard
                title={t.rentalCard3}
                text={t.rentalCard3Txt}
                image={RENTAL_CARDS[2].image}
                href="/rent"
                badge={lang === "de" ? "Family" : "Family"}
              />
            </motion.div>
          </div>

          {/* Rental micro-cta */}
          <div className="mt-10 grid lg:grid-cols-[1fr_0.9fr] gap-6">
            <GlassCard className="p-7 md:p-9">
              <div className="text-xs tracking-[0.28em] text-white/55">
                {lang === "de" ? "RENTAL FLOW" : "RENTAL FLOW"}
              </div>
              <div className="mt-3 text-2xl font-semibold tracking-tight">
                {lang === "de"
                  ? "Schnell reservieren. Premium Abholung."
                  : "Reserve fast. Premium pickup."}
              </div>
              <div className="mt-3 text-sm text-white/65 leading-relaxed">
                {lang === "de"
                  ? "Wähle Bike, Dauer, Datum. Enterprise UI führt dich ohne Reibung durch den Flow."
                  : "Choose bike, duration, date. Enterprise UI guides you through friction-free."}
              </div>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/rent"
                  className="rounded-2xl bg-white text-black px-6 py-3 font-semibold text-center hover:scale-[1.01] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
                >
                  {lang === "de" ? "Rental starten" : "Start rental"}
                </Link>
                <a
                  href={CONTACT.whatsappPrefill}
                  className="rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-center hover:bg-white/10 transition"
                >
                  {lang === "de" ? "WhatsApp Support" : "WhatsApp support"}
                </a>
              </div>
            </GlassCard>

            <GlassCard className="p-7 md:p-9 overflow-hidden">
              <div className="absolute inset-0 pointer-events-none opacity-70 bg-[radial-gradient(80%_70%_at_50%_0%,rgba(255,215,120,0.18),rgba(255,255,255,0))]" />
              <div className="relative">
                <div className="text-xs tracking-[0.28em] text-white/55">
                  {lang === "de" ? "TRUST" : "TRUST"}
                </div>
                <div className="mt-3 text-2xl font-semibold tracking-tight">
                  {lang === "de"
                    ? "Premium Prozesse – weniger Stress."
                    : "Premium operations — less stress."}
                </div>
                <div className="mt-3 text-sm text-white/65 leading-relaxed">
                  {lang === "de"
                    ? "Klare Kommunikation. Saubere Zeitslots. Verlässliche Abwicklung."
                    : "Clear communication. Clean timeslots. Reliable execution."}
                </div>

                <div className="mt-6 grid gap-3">
                  <Bullet label={lang === "de" ? "Schnelle Buchung" : "Fast booking"} />
                  <Bullet label={lang === "de" ? "Transparente Preise" : "Transparent pricing"} />
                  <Bullet label={lang === "de" ? "Premium Support" : "Premium support"} />
                  <Bullet label={lang === "de" ? "Stripe Checkout" : "Stripe checkout"} />
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ====================================================================
         WHY SECTION
         ==================================================================== */}
      <section id={sections.why} className="relative py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div {...(reduceMotion ? {} : fadeUp(0.05))} className="max-w-2xl">
            <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
              {lang === "de" ? "Why" : "Why"}
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionWhy}
            </h2>
            <p className="mt-5 text-white/70 leading-relaxed text-lg">
              {t.whySub}
            </p>
          </motion.div>

          <div className="mt-14 grid md:grid-cols-3 gap-6">
            <motion.div {...(reduceMotion ? {} : scaleIn(0.08))}>
              <FeatureCard
                title={t.whyA}
                text={t.whyATxt}
                icon="bike"
              />
            </motion.div>
            <motion.div {...(reduceMotion ? {} : scaleIn(0.12))}>
              <FeatureCard
                title={t.whyB}
                text={t.whyBTxt}
                icon="map"
              />
            </motion.div>
            <motion.div {...(reduceMotion ? {} : scaleIn(0.16))}>
              <FeatureCard
                title={t.whyC}
                text={t.whyCTxt}
                icon="shield"
              />
            </motion.div>
          </div>

          {/* "Since 1995" heritage seal */}
          <div className="mt-16 flex justify-center">
            <div className="relative">
              <div className="absolute -inset-6 rounded-full bg-[radial-gradient(70%_70%_at_50%_0%,rgba(255,215,120,0.18),rgba(255,255,255,0))]" />
              <div className="relative h-28 w-28 rounded-full border border-white/15 bg-white/5 flex items-center justify-center shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
                <div className="text-center">
                  <div className="text-[10px] tracking-[0.34em] text-white/45">
                    EST.
                  </div>
                  <div className="text-3xl font-semibold tracking-tight">
                    {BRAND.since}
                  </div>
                  <div className="text-[10px] tracking-[0.34em] text-white/45">
                    {BRAND.location.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mini "enterprise note" */}
          <div className="mt-10 text-center text-sm text-white/55">
            {lang === "de"
              ? "Enterprise UI/UX: Motion system, microglow, trust architecture, conversion-first."
              : "Enterprise UI/UX: motion system, microglow, trust architecture, conversion-first."}
          </div>
        </div>
      </section>

      {/* ====================================================================
         GALLERY
         ==================================================================== */}
      <section id="gallery" className="relative py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div {...(reduceMotion ? {} : fadeUp(0.05))} className="max-w-2xl">
            <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
              {lang === "de" ? "Gallery" : "Gallery"}
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionGallery}
            </h2>
            <p className="mt-5 text-white/70 leading-relaxed text-lg">
              {lang === "de"
                ? "Cinematic Momente – Touren, Bikes, Valley Views."
                : "Cinematic moments — tours, bikes, valley views."}
            </p>
          </motion.div>

          <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {GALLERY.map((src, idx) => (
              <motion.div key={src} {...(reduceMotion ? {} : scaleIn(0.05 + idx * 0.03))}>
                <GalleryCard src={src} idx={idx} />
              </motion.div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <Link
              href="/buchen"
              className="rounded-2xl bg-white text-black px-8 py-4 font-semibold hover:scale-[1.02] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
            >
              {lang === "de" ? "Tour jetzt buchen" : "Book a tour now"}
            </Link>
          </div>
        </div>
      </section>

      {/* ====================================================================
         TESTIMONIALS
         ==================================================================== */}
      <section className="relative py-24 border-t border-white/10 bg-white/[0.03]">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div {...(reduceMotion ? {} : fadeUp(0.05))} className="max-w-2xl">
            <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
              {lang === "de" ? "Testimonials" : "Testimonials"}
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionTestimonials}
            </h2>
          </motion.div>

          <div className="mt-14 grid md:grid-cols-3 gap-6">
            <motion.div {...(reduceMotion ? {} : scaleIn(0.06))}>
              <TestimonialCard quote={t.t1} name={t.t1n} />
            </motion.div>
            <motion.div {...(reduceMotion ? {} : scaleIn(0.10))}>
              <TestimonialCard quote={t.t2} name={t.t2n} />
            </motion.div>
            <motion.div {...(reduceMotion ? {} : scaleIn(0.14))}>
              <TestimonialCard quote={t.t3} name={t.t3n} />
            </motion.div>
          </div>

          {/* Stripe trust line */}
          <div className="mt-14 flex justify-center">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/12 bg-white/5 px-5 py-3 text-sm text-white/70">
              <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
              {lang === "de"
                ? "Stripe gesichert • Premium Ablauf • Sofortbestätigung"
                : "Stripe secured • Premium operations • Instant confirmation"}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
         FAQ
         ==================================================================== */}
      <section id={sections.faq} className="relative py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6">
          <motion.div {...(reduceMotion ? {} : fadeUp(0.05))} className="max-w-2xl">
            <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
              {lang === "de" ? "FAQ" : "FAQ"}
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {t.sectionFAQ}
            </h2>
          </motion.div>

          <div className="mt-14 grid lg:grid-cols-2 gap-6">
            <FAQItem q={t.faq1q} a={t.faq1a} />
            <FAQItem q={t.faq2q} a={t.faq2a} />
            <FAQItem q={t.faq3q} a={t.faq3a} />
            <FAQItem q={t.faq4q} a={t.faq4a} />
          </div>

          <div className="mt-12 rounded-3xl border border-white/10 bg-white/[0.04] p-7 md:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="text-2xl font-semibold tracking-tight">
                {lang === "de" ? "Noch Fragen?" : "More questions?"}
              </div>
              <div className="mt-2 text-white/65">
                {lang === "de"
                  ? "Kontaktiere uns direkt – oder nutze WhatsApp."
                  : "Contact us directly — or use WhatsApp."}
              </div>
            </div>

            <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3">
              <a
                href={CONTACT.whatsappPrefill}
                className="rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-center hover:bg-white/10 transition"
              >
                WhatsApp
              </a>
              <a
                href={`tel:${CONTACT.phoneDisplay.replace(/\s/g, "")}`}
                className="rounded-2xl bg-white text-black px-6 py-3 font-semibold text-center hover:scale-[1.01] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
              >
                {lang === "de" ? "Jetzt anrufen" : "Call now"}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
         FINAL CTA
         ==================================================================== */}
      <section className="relative py-24 border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6">
          <div className="rounded-[32px] border border-white/10 bg-white/[0.04] overflow-hidden relative">
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(80%_70%_at_50%_0%,rgba(255,215,120,0.20),rgba(255,255,255,0))]" />
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(55%_55%_at_85%_45%,rgba(120,180,255,0.12),rgba(0,0,0,0))]" />
            <div className="relative p-10 md:p-14">
              <motion.div {...(reduceMotion ? {} : fadeUp(0.04))} className="max-w-3xl">
                <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
                  {lang === "de" ? "Final" : "Final"}
                </div>
                <h2 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
                  {t.sectionFinalCtaTitle}
                </h2>
                <p className="mt-6 text-white/70 leading-relaxed text-lg">
                  {t.sectionFinalCtaSub}
                </p>

                <div className="mt-10 flex flex-col sm:flex-row gap-4">
                  <Link
                    href="/buchen"
                    className="rounded-2xl bg-white text-black px-8 py-4 font-semibold text-center hover:scale-[1.02] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
                  >
                    {t.finalCta}
                  </Link>
                  <Link
                    href="/rent"
                    className="rounded-2xl border border-white/12 bg-white/5 px-8 py-4 font-semibold text-center hover:bg-white/10 transition"
                  >
                    {lang === "de" ? "Rental öffnen" : "Open rental"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConciergeOpen(true)}
                    className="rounded-2xl border border-amber-300/20 bg-amber-200/10 px-8 py-4 font-semibold text-center hover:bg-amber-200/15 transition"
                  >
                    {lang === "de" ? "AI Concierge" : "AI Concierge"}
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
         FOOTER
         ==================================================================== */}
      <footer className="relative border-t border-white/10 py-14">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid md:grid-cols-3 gap-10">
            <div>
              <div className="text-lg font-semibold tracking-tight">{BRAND.name}</div>
              <div className="mt-2 text-sm text-white/60 leading-relaxed">
                {lang === "de"
                  ? "Premium Bike Tours & Rentals – Lauterbrunnen."
                  : "Premium bike tours & rentals — Lauterbrunnen."}
              </div>
              <div className="mt-4 text-xs text-white/45 tracking-[0.28em] uppercase">
                {t.footerNote}
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold text-white/85">
                {lang === "de" ? "Navigation" : "Navigation"}
              </div>
              <div className="mt-4 space-y-2 text-sm text-white/60">
                <button type="button" onClick={() => scrollToId(sections.tours)} className="hover:text-white/85 transition">
                  {t.navTours}
                </button>
                <div />
                <button type="button" onClick={() => scrollToId(sections.rental)} className="hover:text-white/85 transition">
                  {t.navRental}
                </button>
                <div />
                <button type="button" onClick={() => scrollToId(sections.why)} className="hover:text-white/85 transition">
                  {t.navWhy}
                </button>
                <div />
                <button type="button" onClick={() => scrollToId(sections.faq)} className="hover:text-white/85 transition">
                  {t.navFAQ}
                </button>
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold text-white/85">
                {lang === "de" ? "Kontakt" : "Contact"}
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <a
                  href={`tel:${CONTACT.phoneDisplay.replace(/\s/g, "")}`}
                  className="block text-white/70 hover:text-white/90 transition"
                >
                  {CONTACT.phoneDisplay}
                </a>
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="block text-white/70 hover:text-white/90 transition"
                >
                  {CONTACT.email}
                </a>
                <a
                  href={CONTACT.whatsappPrefill}
                  className="inline-flex items-center justify-center rounded-2xl border border-white/12 bg-white/5 px-5 py-3 font-semibold hover:bg-white/10 transition"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/45">
            <div>
              {t.footerLegal} {new Date().getFullYear()} {BRAND.name}. {lang === "de" ? "Alle Rechte vorbehalten." : "All rights reserved."}
            </div>
            <div className="text-white/40">
              {lang === "de"
                ? "Premium UI • Motion System • Stripe Ready"
                : "Premium UI • Motion System • Stripe Ready"}
            </div>
          </div>
        </div>
      </footer>

      {/* ====================================================================
         MOBILE STICKY CONVERSION BAR
         ==================================================================== */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/75 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center gap-3">
          <Link
            href="/buchen"
            className="flex-1 rounded-2xl bg-white text-black py-3 font-semibold text-center shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
          >
            {t.ctaPrimary}
          </Link>
          <Link
            href="/rent"
            className="flex-1 rounded-2xl border border-white/12 bg-white/5 py-3 font-semibold text-center"
          >
            {t.ctaSecondary}
          </Link>
        </div>
      </div>

      {/* Spacer for sticky bar */}
      <div className="md:hidden h-24" />

      {/* ====================================================================
         FLOATING CONCIERGE BUTTON (DESKTOP+MOBILE)
         ==================================================================== */}
      <button
        type="button"
        onClick={() => setConciergeOpen(true)}
        className="fixed z-[60] bottom-28 md:bottom-8 right-6 md:right-8 rounded-full border border-amber-300/20 bg-amber-200/10 backdrop-blur-xl px-5 py-4 shadow-[0_25px_80px_rgba(0,0,0,0.55)] hover:bg-amber-200/15 transition"
      >
        <div className="text-[11px] tracking-[0.22em] text-amber-50/80">
          AI
        </div>
        <div className="text-sm font-semibold text-amber-50/90">
          Concierge
        </div>
      </button>

      {/* ====================================================================
         CONCIERGE MODAL (DEMO)
         ==================================================================== */}
      <AnimatePresence>
        {mounted && conciergeOpen && (
          <motion.div
            {...fadeIn(0)}
            className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm flex items-end md:items-center justify-center p-4"
            onClick={() => setConciergeOpen(false)}
          >
            <motion.div
              {...scaleIn(0.05)}
              className="w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <GlassCard className="p-6 md:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs tracking-[0.34em] text-white/55 uppercase">
                      {t.conciergeTitle}
                    </div>
                    <div className="mt-2 text-2xl font-semibold tracking-tight">
                      {lang === "de" ? "Premium Support – sofort" : "Premium support — instantly"}
                    </div>
                    <div className="mt-3 text-sm text-white/65 leading-relaxed">
                      {t.conciergeSub}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConciergeOpen(false)}
                    className="rounded-2xl border border-white/12 bg-white/5 px-4 py-2 text-sm hover:bg-white/10 transition"
                  >
                    {lang === "de" ? "Schließen" : "Close"}
                  </button>
                </div>

                <div className="mt-6 rounded-3xl border border-white/10 bg-black/30 p-5">
                  <div className="text-[11px] tracking-[0.28em] text-white/45">
                    {lang === "de" ? "DEMO HINWEIS" : "DEMO NOTE"}
                  </div>
                  <div className="mt-2 text-sm text-white/70 leading-relaxed">
                    {lang === "de"
                      ? "Hier kommt dein AI Concierge Chat (Widget). In der Demo zeigen wir den Premium Rahmen & UI."
                      : "Your AI concierge chat (widget) goes here. Demo shows premium frame & UI."}
                  </div>
                </div>

                <div className="mt-6 grid sm:grid-cols-2 gap-3">
                  <Link
                    href="/buchen"
                    className="rounded-2xl bg-white text-black px-6 py-3 font-semibold text-center hover:scale-[1.01] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
                  >
                    {lang === "de" ? "Tour buchen" : "Book tour"}
                  </Link>
                  <Link
                    href="/rent"
                    className="rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-center hover:bg-white/10 transition"
                  >
                    {lang === "de" ? "Rental öffnen" : "Open rental"}
                  </Link>
                </div>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

/* ========================================================================
   COMPONENTS
   ======================================================================== */

function NavLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-[12px] px-3 py-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 transition text-white/75"
    >
      {label}
    </button>
  );
}

function LangToggle({
  lang,
  setLang,
  label,
  compact,
}: {
  lang: Lang;
  setLang: (v: Lang) => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2", compact && "gap-1")}>
      {!compact && <div className="text-[11px] text-white/50">{label}</div>}
      <div className="inline-flex rounded-full border border-white/12 bg-white/5 overflow-hidden">
        <button
          type="button"
          onClick={() => setLang("de")}
          className={cn(
            "px-3 py-2 text-[12px] transition",
            lang === "de" ? "bg-white text-black font-semibold" : "text-white/75 hover:bg-white/10"
          )}
        >
          DE
        </button>
        <button
          type="button"
          onClick={() => setLang("en")}
          className={cn(
            "px-3 py-2 text-[12px] transition",
            lang === "en" ? "bg-white text-black font-semibold" : "text-white/75 hover:bg-white/10"
          )}
        >
          EN
        </button>
      </div>
    </div>
  );
}

function GlassCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "relative rounded-[28px] border border-white/10 bg-white/[0.04] backdrop-blur-xl",
        "shadow-[0_0_0_1px_rgba(255,255,255,0.02)]",
        className
      )}
    >
      {children}
    </div>
  );
}

function TrustChip({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-[12px] text-white/75">
      {label}
    </div>
  );
}

function LuxuryCTA({
  href,
  title,
  subtitle,
  tone,
}: {
  href: string;
  title: string;
  subtitle: string;
  tone: "primary" | "secondary";
}) {
  const primary = tone === "primary";
  return (
    <Link
      href={href}
      className={cn(
        "group relative block rounded-3xl px-7 py-6 overflow-hidden transition",
        "shadow-[0_22px_70px_rgba(0,0,0,0.55)]",
        primary
          ? "bg-white text-black hover:scale-[1.01] active:scale-[0.99]"
          : "border border-white/14 bg-white/8 hover:bg-white/12 hover:border-white/20"
      )}
    >
      {/* Microglow */}
      <span
        className={cn(
          "absolute inset-0 pointer-events-none opacity-70",
          primary
            ? "bg-[radial-gradient(70%_80%_at_50%_0%,rgba(255,215,120,0.45),rgba(255,255,255,0))]"
            : "bg-[radial-gradient(70%_80%_at_50%_0%,rgba(255,215,120,0.25),rgba(255,255,255,0))]"
        )}
      />
      <div className="relative">
        <div className={cn("text-lg font-semibold", primary ? "text-black" : "text-white")}>
          {title}
        </div>
        <div className={cn("mt-1 text-sm", primary ? "text-black/70" : "text-white/65")}>
          {subtitle}
        </div>

        <div className={cn("mt-4 inline-flex items-center gap-2 text-sm font-semibold", primary ? "text-black" : "text-white")}>
          <span className="opacity-80 group-hover:opacity-100 transition">
            {primary ? "→" : "→"}
          </span>
          <span className="opacity-80 group-hover:opacity-100 transition">
            {primary ? "Continue" : "Open"}
          </span>
        </div>
      </div>
    </Link>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 px-5 py-4 flex items-center justify-between gap-4">
      <div className="text-[11px] tracking-[0.28em] text-white/45 uppercase">{label}</div>
      <div className="text-sm font-semibold text-white/85">{value}</div>
    </div>
  );
}

function TourCard({
  lang,
  title,
  text,
  duration,
  level,
  highlights,
  meta1,
  meta2,
  meta3,
  image,
  cta,
  href,
}: {
  lang: Lang;
  title: string;
  text: string;
  duration: string;
  level: string;
  highlights: string;
  meta1: string;
  meta2: string;
  meta3: string;
  image: string;
  cta: string;
  href: string;
}) {
  return (
    <GlassCard className="overflow-hidden">
      <div className="relative h-56 md:h-64">
        <Image
          src={image}
          alt={title}
          fill
          className="object-cover"
          priority={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/5" />
        <div className="absolute inset-0 p-6 flex flex-col justify-end">
          <div className="text-[11px] tracking-[0.28em] text-white/55">
            {lang === "de" ? "GUIDED TOUR" : "GUIDED TOUR"}
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight">{title}</div>
          <div className="mt-2 text-sm text-white/70 leading-relaxed max-w-xl">{text}</div>
        </div>
      </div>

      <div className="p-6 md:p-7 space-y-5">
        <div className="grid sm:grid-cols-3 gap-3">
          <Meta label={meta1} value={duration} />
          <Meta label={meta2} value={level} />
          <Meta label={meta3} value={highlights} />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href={href}
            className="flex-1 rounded-2xl bg-white text-black px-6 py-3 font-semibold text-center hover:scale-[1.01] active:scale-[0.99] transition shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
          >
            {cta}
          </Link>
          <Link
            href={href}
            className="flex-1 rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-center hover:bg-white/10 transition"
          >
            {lang === "de" ? "Details ansehen" : "View details"}
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 px-5 py-4">
      <div className="text-[11px] tracking-[0.28em] text-white/45 uppercase">{label}</div>
      <div className="mt-2 text-sm text-white/80 leading-relaxed">{value}</div>
    </div>
  );
}

function RentalCard({
  title,
  text,
  image,
  href,
  badge,
}: {
  title: string;
  text: string;
  image: string;
  href: string;
  badge: string;
}) {
  return (
    <Link href={href} className="block">
      <GlassCard className="overflow-hidden group">
        <div className="relative h-44">
          <Image src={image} alt={title} fill className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/5" />
          <div className="absolute top-4 left-4">
            <div className="rounded-full border border-amber-300/25 bg-amber-200/10 px-3 py-1 text-[11px] tracking-[0.22em] text-amber-50/80">
              {badge}
            </div>
          </div>
        </div>
        <div className="p-6 md:p-7">
          <div className="text-xl font-semibold tracking-tight">{title}</div>
          <div className="mt-3 text-sm text-white/70 leading-relaxed">{text}</div>
          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white/80 group-hover:text-white transition">
            <span>→</span>
            <span>{title}</span>
          </div>
        </div>
      </GlassCard>
    </Link>
  );
}

function FeatureCard({
  title,
  text,
  icon,
}: {
  title: string;
  text: string;
  icon: "bike" | "map" | "shield";
}) {
  const Icon = () => {
    // Simple inline icons without deps
    if (icon === "bike") {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white/80">
          <path d="M5 17a4 4 0 1 0 0 .01V17Zm14 0a4 4 0 1 0 0 .01V17Z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7 17l4-8h4l2 4m-3-8h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (icon === "map") {
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white/80">
          <path d="M10 18l-6 2V6l6-2 4 2 6-2v14l-6 2-4-2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 4v14M14 6v14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white/80">
        <path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9.5 12l1.8 1.8L15 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  };

  return (
    <GlassCard className="p-7 md:p-9">
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-2xl border border-white/12 bg-white/5 flex items-center justify-center">
          <Icon />
        </div>
        <div>
          <div className="text-xl font-semibold tracking-tight">{title}</div>
          <div className="mt-3 text-sm text-white/70 leading-relaxed">{text}</div>
        </div>
      </div>
      <div className="mt-8 h-px w-full bg-white/10" />
      <div className="mt-6 text-xs text-white/45 leading-relaxed">
        {title} • {BRAND.name} • {BRAND.location}
      </div>
    </GlassCard>
  );
}

function Bullet({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-white/75">
      <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
      <span>{label}</span>
    </div>
  );
}

function GalleryCard({ src, idx }: { src: string; idx: number }) {
  return (
    <GlassCard className="overflow-hidden">
      <div className="relative h-56">
        <Image
          src={src}
          alt={`Gallery ${idx + 1}`}
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/0" />
        <div className="absolute bottom-4 left-4">
          <div className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[11px] tracking-[0.22em] text-white/70">
            IMBODEN
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function TestimonialCard({ quote, name }: { quote: string; name: string }) {
  return (
    <GlassCard className="p-7 md:p-9">
      <div className="text-2xl text-white/25 leading-none">“</div>
      <div className="mt-2 text-sm text-white/80 leading-relaxed">{quote}</div>
      <div className="mt-6 text-xs text-white/50 tracking-[0.22em] uppercase">
        {name}
      </div>
    </GlassCard>
  );
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <GlassCard className="p-7 md:p-9">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left flex items-start justify-between gap-4"
      >
        <div className="text-lg font-semibold tracking-tight">{q}</div>
        <div
          className={cn(
            "h-10 w-10 rounded-2xl border border-white/12 bg-white/5 flex items-center justify-center transition",
            open && "bg-white text-black"
          )}
        >
          <span className="text-lg leading-none">{open ? "–" : "+"}</span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            {...fadeUp(0.02)}
            className="mt-4 text-sm text-white/70 leading-relaxed"
          >
            {a}
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}