"use client";

/**
 * Imboden Bike — Enterprise Booking Wizard (Premium 0.1%)
 * - Apple-like cinematic UI
 * - True pricing model (2–3 / 4+)
 * - Availability check with /api/availability
 * - Request fallback (mailto) when not available (or out of regular days)
 * - Sticky summary sidebar desktop + sticky mobile CTA
 * - Uses existing public images:
 *   /public/hero-tours.jpg
 *   /public/tour-waterfall.jpg
 *   /public/tour-viewpoint.jpg
 *
 * NOTE:
 * This file must default export a React component.
 * API logic belongs in src/app/api/.../route.ts (not here).
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { TOURS, TourId, PackageTier } from "@/lib/products";

// -------------------------------------------------------------------------------------
// Brand + Business Rules (Imboden Bike)
// -------------------------------------------------------------------------------------

type Step = 1 | 2 | 3 | 4;

const BRAND = {
  name: "Imboden Bike",
  tagline: "Geführte Premium E-Bike Touren",
  location: "Lauterbrunnen",
  since: 1995,
};

const BOOKING = {
  minPeople: 2,
  maxPeople: 13,
  minAge: 16,
  regularDaysLabel: "Mittwoch, Samstag & Sonntag",
  depositRate: 0.5,
  // shown in UI (can differ from API opening hours)
  support: {
    // Demo contact per your memory:
    email: "max@artintelligence.ch",
    phone: "+49 171 4178255",
  },
};

const TOUR_MEDIA: Record<TourId, { image: string; accent: "gold" | "ice" }> = {
  waterfall: { image: "/tour-waterfall.jpg", accent: "gold" },
  viewpoint: { image: "/tour-viewpoint.jpg", accent: "ice" },
};

const HERO_IMAGE = "/hero-tours.jpg";

// True price model you provided (applies to both tours)
function pricePerPersonCHF(tier: PackageTier, people: number) {
  const group = people <= 3 ? "small" : "large";
  if (tier === "basic") return group === "small" ? 350 : 250;
  return group === "small" ? 450 : 350;
}

function moneyCHF(n: number) {
  // Swiss formatting style
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString("de-CH", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function safeParseInt(v: string) {
  const cleaned = v.replace(/[^\d]/g, "");
  if (!cleaned) return null;
  const num = parseInt(cleaned, 10);
  return Number.isFinite(num) ? num : null;
}

function buildInquiryMailto(params: {
  tourTitle: string;
  tier: PackageTier;
  people: number;
  dateLabel: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  reason?: string;
}) {
  const to = BOOKING.support.email;
  const subject = `Anfrage – ${BRAND.name} (${params.tourTitle})`;

  const lines = [
    `Hallo ${BRAND.name} Team,`,
    ``,
    `ich möchte eine Anfrage stellen (auf Anfrage / außerhalb Verfügbarkeit):`,
    `- Tour: ${params.tourTitle}`,
    `- Paket: ${params.tier === "premium" ? "Premium" : "Basic"}`,
    `- Personen: ${params.people}`,
    `- Datum/Zeit: ${params.dateLabel} ${params.time}`,
    ``,
    `Kontaktdaten:`,
    `- Name: ${params.name || "-"}`,
    `- E-Mail: ${params.email || "-"}`,
    `- Telefon: ${params.phone || "-"}`,
    ``,
    params.reason ? `Hinweis/Grund: ${params.reason}` : ``,
    ``,
    `Vielen Dank!`,
  ].filter(Boolean);

  const body = lines.join("\n");
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// -------------------------------------------------------------------------------------
// Availability contract (server -> client)
// -------------------------------------------------------------------------------------

type AvailabilityResult =
  | { available: true; reserved?: number; capacity?: number; date?: string; time?: string }
  | {
      available: false;
      reason: string;
      canRequest?: boolean;
      allowedDays?: string[];
      allowedTimes?: string[];
      reserved?: number;
      capacity?: number;
      date?: string;
      time?: string;
      minPeople?: number;
    };

function humanReason(reason: string) {
  // Human friendly mapping for UI
  switch (reason) {
    case "outside_season":
      return "Außerhalb der Saison.";
    case "outside_opening_hours":
      return "Außerhalb der Öffnungszeiten.";
    case "invalid_time_slot":
      return "Ungültige Startzeit.";
    case "min_people_not_reached":
      return "Mindestanzahl Personen nicht erreicht.";
    case "outside_regular_days":
      return `Reguläre Tourtage sind: ${BOOKING.regularDaysLabel}.`;
    case "slot_full":
      return "Dieses Zeitfenster ist ausgebucht.";
    case "past_date":
      return "Datum liegt in der Vergangenheit.";
    case "invalid_date":
      return "Ungültiges Datum.";
    case "invalid_people":
      return "Ungültige Personenanzahl.";
    case "invalid_request":
      return "Ungültige Anfrage.";
    case "network_error":
      return "Netzwerkfehler. Bitte erneut versuchen.";
    case "server_error":
      return "Serverfehler. Bitte später erneut versuchen.";
    default:
      return "Nicht verfügbar.";
  }
}

// -------------------------------------------------------------------------------------
// UI atoms (Premium look)
// -------------------------------------------------------------------------------------

function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-white/10", className)} />;
}

function GlowPill({
  children,
  tone = "gold",
  className,
}: {
  children: React.ReactNode;
  tone?: "gold" | "ice";
  className?: string;
}) {
  const glow =
    tone === "gold"
      ? "shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_18px_60px_rgba(255,197,110,0.16)]"
      : "shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_18px_60px_rgba(120,190,255,0.14)]";

  const border = tone === "gold" ? "border-amber-200/20" : "border-sky-200/20";
  const bg = tone === "gold" ? "bg-amber-200/10" : "bg-sky-200/10";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] tracking-[0.22em] text-white/80",
        border,
        bg,
        glow,
        className
      )}
    >
      {children}
    </span>
  );
}

function PrimaryButton({
  children,
  disabled,
  onClick,
  className,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl px-6 py-4 font-semibold",
        "transition will-change-transform",
        "shadow-[0_18px_60px_rgba(0,0,0,0.55)]",
        disabled
          ? "bg-white/15 text-white/45 cursor-not-allowed"
          : "bg-white text-black hover:scale-[1.01] active:scale-[0.99]",
        className
      )}
    >
      <span className="relative z-10">{children}</span>
      {!disabled && (
        <span
          className={cn(
            "pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition",
            "bg-[radial-gradient(80%_120%_at_50%_0%,rgba(255,210,120,0.35),rgba(255,255,255,0)_55%)]"
          )}
        />
      )}
    </button>
  );
}

function SecondaryButton({
  children,
  onClick,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-2xl px-6 py-4 bg-white/10 hover:bg-white/15 text-white",
        "transition shadow-[0_0_0_1px_rgba(255,255,255,0.06)]",
        className
      )}
    >
      {children}
    </button>
  );
}

function GlassCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl",
        "shadow-[0_0_0_1px_rgba(255,255,255,0.02),0_22px_80px_rgba(0,0,0,0.55)]",
        className
      )}
    >
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  inputMode,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <div className="mb-2 text-xs tracking-[0.18em] text-white/45">{label}</div>
      <input
        value={value}
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-full rounded-2xl bg-black/40 border border-white/15 px-5 py-4",
          "text-white placeholder:text-white/25 outline-none",
          "focus:border-white/30 focus:bg-black/55 transition"
        )}
      />
    </label>
  );
}

// -------------------------------------------------------------------------------------
// Page
// -------------------------------------------------------------------------------------

export default function Page() {
  // Step
  const [step, setStep] = useState<Step>(1);

  // Selection
  const [tourId, setTourId] = useState<TourId>("waterfall");
  const [tier, setTier] = useState<PackageTier>("basic");

  // People input (enterprise typing safe)
  const [people, setPeople] = useState<number>(BOOKING.minPeople);
  const [peopleInput, setPeopleInput] = useState<string>(String(BOOKING.minPeople));

  // Date/time
  const [date, setDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().split("T")[0];
  });
  const [time, setTime] = useState("09:00");

  // Customer
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Terms
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Availability
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [checking, setChecking] = useState(false);

  // Submit
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // UI refs for smooth transitions (optional)
  const topRef = useRef<HTMLDivElement | null>(null);

  const tour = useMemo(() => TOURS.find((t) => t.id === tourId) ?? TOURS[0], [tourId]);

  // Pricing totals (true Imboden prices)
  const per = useMemo(() => pricePerPersonCHF(tier, people), [tier, people]);
  const total = useMemo(() => per * people, [per, people]);
  const deposit = useMemo(() => Math.round(total * BOOKING.depositRate), [total]);
  const restOnSite = useMemo(() => total - deposit, [total, deposit]);

  // dateISO for API
  const dateISO = useMemo(() => {
    if (!date || !time) return "";
    const dt = new Date(`${date}T${time}:00`);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toISOString();
  }, [date, time]);

  // People typing handler
  function onPeopleTyping(v: string) {
    const cleaned = v.replace(/[^\d]/g, "");
    setPeopleInput(cleaned);

    if (cleaned.trim() === "") {
      // allow temporary empty while typing
      return;
    }

    const n = safeParseInt(cleaned);
    if (n === null) return;

    const clamped = clamp(n, BOOKING.minPeople, BOOKING.maxPeople);
    setPeople(clamped);
  }

  function normalizePeopleOnBlur() {
    if (peopleInput.trim() === "") {
      setPeople(BOOKING.minPeople);
      setPeopleInput(String(BOOKING.minPeople));
      return;
    }

    const n = safeParseInt(peopleInput);
    if (n === null) {
      setPeople(BOOKING.minPeople);
      setPeopleInput(String(BOOKING.minPeople));
      return;
    }

    const clamped = clamp(n, BOOKING.minPeople, BOOKING.maxPeople);
    setPeople(clamped);
    setPeopleInput(String(clamped));
  }

  // Keep input in sync when +/- used
  useEffect(() => {
    setPeopleInput(String(people));
  }, [people]);

  // Availability check (live)
  useEffect(() => {
    let cancelled = false;

    async function run() {
      setErrorMsg(null);

      if (!dateISO) {
        setAvailability(null);
        return;
      }

      setChecking(true);
      try {
        const res = await fetch("/api/availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dateISO, tourId, tier, people }),
        });

        const json = (await res.json()) as AvailabilityResult;
        if (!cancelled) setAvailability(json);
      } catch {
        if (!cancelled) setAvailability({ available: false, reason: "network_error", canRequest: true });
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [dateISO, tourId, tier, people]);

  // Step validation
  const canStep2 = people >= BOOKING.minPeople && people <= BOOKING.maxPeople && Boolean(dateISO);
  const canStep3 = name.trim().length >= 2 && email.includes("@");
  const canPay = canStep3 && acceptedTerms && availability?.available === true;

  const canRequest =
    canStep3 &&
    acceptedTerms &&
    availability &&
    availability.available === false &&
    Boolean(availability.canRequest);

  const inquiryHref = useMemo(() => {
    return buildInquiryMailto({
      tourTitle: tour?.title?.de ?? String(tourId),
      tier,
      people,
      dateLabel: date,
      time,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      reason: availability && availability.available === false ? availability.reason : undefined,
    });
  }, [tour, tourId, tier, people, date, time, name, email, phone, availability]);

  // Booking action
  async function payDeposit() {
    setErrorMsg(null);
    if (!canPay) return;

    setSubmitting(true);
    try {
      // 1) create booking
      const createRes = await fetch("/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingType: "TOUR",
          tourId,
          tier,
          people,
          date: dateISO,
          depositRate: BOOKING.depositRate,
          acceptedTerms: true,
          customer: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || undefined,
          },
          pricing: {
            perPersonCHF: per,
            totalCHF: total,
            depositCHF: deposit,
            restOnSiteCHF: restOnSite,
          },
        }),
      });

      const createJson = await createRes.json();
      if (!createRes.ok || !createJson?.ok) {
        throw new Error(createJson?.error || "Booking create failed");
      }

      const bookingId = createJson.booking?.id as string | undefined;
      if (!bookingId) throw new Error("Missing bookingId");

      // 2) stripe checkout
      const stripeRes = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });

      const stripeJson = await stripeRes.json();
      if (!stripeRes.ok || !stripeJson?.ok || !stripeJson?.url) {
        throw new Error(stripeJson?.error || "Stripe checkout failed");
      }

      window.location.href = stripeJson.url as string;
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setSubmitting(false);
    }
  }

  function goNext() {
    setStep((s) => (s < 4 ? ((s + 1) as Step) : s));
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function goPrev() {
    setStep((s) => (s > 1 ? ((s - 1) as Step) : s));
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  // Availability label
  const availabilityLabel = useMemo(() => {
    if (checking) return { text: "prüfe …", tone: "text-white/70" };
    if (!availability) return { text: "—", tone: "text-white/45" };
    if (availability.available) return { text: "verfügbar", tone: "text-emerald-300" };
    return { text: "nicht verfügbar", tone: "text-red-300" };
  }, [checking, availability]);

  // Stepper UI
  function StepPill({ n, label }: { n: Step; label: string }) {
    const active = step === n;
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-full px-3 py-2 border text-[11px] tracking-[0.24em] uppercase",
          active ? "border-white/25 bg-white/10 text-white" : "border-white/10 bg-white/5 text-white/50"
        )}
      >
        <span
          className={cn(
            "inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px]",
            active ? "bg-white/15 text-white" : "bg-white/10 text-white/55"
          )}
        >
          {n}
        </span>
        <span>{label}</span>
      </div>
    );
  }

  // Tour copy (your real text, enterprise shortened & polished)
  const tourLongCopy = useMemo(() => {
    if (tourId === "waterfall") {
      return {
        kicker: "Natur pur • Wasserfälle • Geschichte",
        bullets: [
          "Staubbachfall, Mürrenbachfall, Mattenbachfall & weitere Highlights",
          "Fachkundiger lokaler Guide • geeignet für jedes Fahrkönnen",
          "Im hinteren Tal: Spuren von Silber/Blei/Eisen-Abbau & Kalkbrennerei",
          "Auf Wunsch: Erweiterung mit Trümmelbachfällen",
        ],
        story:
          "Diese abwechslungsreiche Tour führt dich durch das Herz des Lauterbrunnentals – spektakuläre Wasserfälle, alpine Landschaften und faszinierende Spuren der regionalen Geschichte.",
      };
    }
    return {
      kicker: "Panorama • Aussichtspunkte • Fotomomente",
      bullets: [
        "Sausbachfall, Sulwald Aussichtspunkt & Isenfluh",
        "Panoramablicke auf Alpen und Tal • perfekt für Fotos",
        "Fachkundiger lokaler Guide • geeignet für jedes Fahrkönnen",
        "Rückweg mit Blick auf den majestätischen Staubbachfall",
      ],
      story:
        "Die Viewpoint Tour kombiniert Panorama und alpine Weite: Aussichtspunkte hoch über dem Tal, idyllische Bergdörfer und ein Abschluss mit Staubbachfall-Blick.",
    };
  }, [tourId]);

  // Package inclusions (your real content)
  const inclusions = useMemo(() => {
    const base = [
      "E-Bike",
      "Guide (lokal & fachkundig)",
      "Helm",
      "Snacks & Drinks während der Tour",
      "20% Rabatt auf Souvenir T-Shirt",
      "20% Rabatt auf Bike Trikot",
    ];
    const premium = [
      "E-Bike",
      "Guide (lokal & fachkundig)",
      "Helm",
      "Snacks & Drinks während der Tour",
      "Kostenloses Souvenir T-Shirt",
      "Kostenloses Bike Trikot",
    ];
    return { base, premium };
  }, []);

  // Cinematic background
  return (
    <main className="min-h-screen bg-black text-white">
      {/* fixed cinematic backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(255,255,255,0.10),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(55%_55%_at_0%_20%,rgba(255,210,120,0.10),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(55%_55%_at_100%_35%,rgba(120,180,255,0.09),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 opacity-[0.65] bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2),rgba(0,0,0,0.85)_55%,rgba(0,0,0,0.95))]" />
      </div>

      <div ref={topRef} className="relative mx-auto max-w-6xl px-6 py-10 md:py-16">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <GlowPill tone="gold">IMBODEN • SEIT {BRAND.since}</GlowPill>
            <span className="text-xs tracking-[0.28em] text-white/45">
              {BRAND.location.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <GlowPill tone="ice">GUIDED EXPERIENCE</GlowPill>
            <span className="hidden sm:inline text-xs text-white/50">
              Support: {BOOKING.support.phone}
            </span>
          </div>
        </div>

        {/* HERO */}
        <div className="mt-8">
          <GlassCard className="overflow-hidden">
            <div className="relative">
              <div className="relative h-[360px] md:h-[420px]">
                <Image
                  src={HERO_IMAGE}
                  alt="Imboden Bike — Lauterbrunnen"
                  fill
                  priority
                  className="object-cover opacity-[0.92]"
                />
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.25),rgba(0,0,0,0.92))]" />
                <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_20%_15%,rgba(255,210,120,0.18),rgba(0,0,0,0))]" />
              </div>

              <div className="absolute inset-x-0 bottom-0 p-7 md:p-10">
                <div className="max-w-3xl">
                  <div className="text-xs tracking-[0.28em] text-white/55">
                    {BRAND.name.toUpperCase()} • {BRAND.location.toUpperCase()}
                  </div>

                  <h1 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight leading-[1.05]">
                    GEFÜHRTE E-BIKE TOUREN
                    <span className="block text-white/70 text-base md:text-lg font-normal mt-4 leading-relaxed">
                      Entdecke die unglaubliche Landschaft von Lauterbrunnen – Natur, Geschichte und Panorama.
                      Tourtage: {BOOKING.regularDaysLabel} (oder auf Anfrage). Preise ab CHF 250.–/Person.
                    </span>
                  </h1>

                  <div className="mt-6 flex flex-wrap items-center gap-2">
                    <GlowPill tone="gold">ANZAHLUNG 50%</GlowPill>
                    <GlowPill tone="ice">MIN. {BOOKING.minPeople} PERSONEN</GlowPill>
                    <GlowPill tone="ice">AB {BOOKING.minAge} JAHREN</GlowPill>
                    <GlowPill tone="gold">PREMIUM SERVICE</GlowPill>
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Stepper */}
        <div className="mt-6 flex flex-wrap gap-2">
          <StepPill n={1} label="TOUR" />
          <StepPill n={2} label="PAKET & ZEIT" />
          <StepPill n={3} label="KONTAKT" />
          <StepPill n={4} label="ZAHLUNG" />
        </div>

        {errorMsg && (
          <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
            {errorMsg}
          </div>
        )}

        {/* Main grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* LEFT */}
          <div className="space-y-6">
            {/* STEP 1 — Tour */}
            {step === 1 && (
              <GlassCard>
                <div className="p-7 md:p-10">
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <div className="text-xs tracking-[0.24em] text-white/50">STEP 1</div>
                      <div className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">
                        Wähle deine Tour
                      </div>
                      <div className="mt-3 text-sm text-white/60 leading-relaxed">
                        Premium Touren mit lokaler Expertise. Kleine Gruppen, maximale Qualität.
                      </div>
                    </div>

                    <div className="hidden md:flex flex-col items-end gap-2">
                      <div className="text-xs text-white/50 tracking-[0.22em]">HERITAGE</div>
                      <div className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white/70">
                        Seit {BRAND.since}
                      </div>
                    </div>
                  </div>

                  <Divider className="my-8" />

                  <div className="grid gap-4">
                    {TOURS.map((t) => {
                      const isActive = t.id === tourId;
                      const media = TOUR_MEDIA[t.id];
                      const tone = media.accent;

                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTourId(t.id)}
                          className={cn(
                            "group w-full text-left overflow-hidden rounded-3xl border transition",
                            "bg-black/20 hover:bg-black/30",
                            isActive ? "border-white/25" : "border-white/10 hover:border-white/20"
                          )}
                        >
                          <div className="grid md:grid-cols-[220px_1fr]">
                            {/* Image */}
                            <div className="relative h-[180px] md:h-[200px]">
                              <Image
                                src={media.image}
                                alt={t.title.de}
                                fill
                                className="object-cover"
                              />
                              <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.15),rgba(0,0,0,0.75))]" />
                              <div
                                className={cn(
                                  "absolute -left-12 -top-12 h-40 w-40 rounded-full blur-3xl opacity-70",
                                  tone === "gold" ? "bg-amber-200/20" : "bg-sky-200/20"
                                )}
                              />
                            </div>

                            {/* Content */}
                            <div className="p-6 md:p-7">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <div className="text-xl font-semibold tracking-tight">{t.title.de}</div>
                                  <div className="mt-2 text-sm text-white/60">
                                    Dauer: {t.duration.de} • Schwierigkeit: {t.difficulty.de} • Strecke: {t.distance}
                                  </div>
                                </div>

                                <div className="shrink-0">
                                  {isActive ? (
                                    <GlowPill tone={tone}>AUSGEWÄHLT</GlowPill>
                                  ) : (
                                    <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] tracking-[0.22em] text-white/50">
                                      WÄHLEN
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="mt-4 text-sm text-white/55 leading-relaxed">
                                {t.id === "waterfall" ? (
                                  <>
                                    Natur pur, atemberaubende Wasserfälle, malerische Landschaften. Optional mit
                                    Trümmelbachfällen.
                                  </>
                                ) : (
                                  <>
                                    Panorama-Ausblicke über dem Tal, Sulwald & Isenfluh – perfekte Fotomomente.
                                  </>
                                )}
                              </div>

                              <div className="mt-5 flex flex-wrap gap-2">
                                <GlowPill tone={tone}>{t.id === "waterfall" ? "WATERFALL" : "VIEWPOINT"}</GlowPill>
                                <GlowPill tone="ice">GUIDE</GlowPill>
                                <GlowPill tone="gold">E-BIKE</GlowPill>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-8">
                    <PrimaryButton onClick={() => setStep(2)}>Weiter zu Paket & Zeit</PrimaryButton>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* STEP 2 — Package & Time */}
            {step === 2 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <div className="text-xs tracking-[0.24em] text-white/50">STEP 2</div>
                      <div className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">
                        Erlebnis konfigurieren
                      </div>
                      <div className="mt-3 text-sm text-white/60 leading-relaxed">
                        Wähle Paket, Datum, Zeit und Gruppengröße. Verfügbarkeit wird live geprüft.
                      </div>
                    </div>

                    <div className="hidden md:block">
                      <GlowPill tone="gold">PREISE ECHT</GlowPill>
                    </div>
                  </div>

                  <Divider />

                  {/* Packages */}
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Basic */}
                    <button
                      type="button"
                      onClick={() => setTier("basic")}
                      className={cn(
                        "relative overflow-hidden rounded-3xl border p-6 text-left transition",
                        tier === "basic"
                          ? "border-white/25 bg-white/10"
                          : "border-white/10 bg-black/25 hover:border-white/20 hover:bg-black/35"
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-lg font-semibold">Basic Paket</div>
                        {tier === "basic" ? <GlowPill tone="ice">AKTIV</GlowPill> : <GlowPill tone="ice">STANDARD</GlowPill>}
                      </div>

                      <div className="mt-3 text-sm text-white/60">
                        Premium Tour • Snacks & Drinks • Rabatte auf Merch
                      </div>

                      <Divider className="my-5" />

                      <ul className="space-y-2 text-sm text-white/70">
                        {inclusions.base.map((x) => (
                          <li key={x} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-white/50" />
                            <span>{x}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4">
                        <div className="text-xs tracking-[0.22em] text-white/50">PREIS / PERSON</div>
                        <div className="mt-2 text-xl font-semibold">
                          CHF {moneyCHF(pricePerPersonCHF("basic", people))}
                        </div>
                        <div className="mt-1 text-xs text-white/50">
                          2–3 Personen: 350 • 4+ Personen: 250
                        </div>
                      </div>
                    </button>

                    {/* Premium */}
                    <button
                      type="button"
                      onClick={() => setTier("premium")}
                      className={cn(
                        "relative overflow-hidden rounded-3xl border p-6 text-left transition",
                        tier === "premium"
                          ? "border-amber-200/25 bg-white/10"
                          : "border-white/10 bg-black/25 hover:border-white/20 hover:bg-black/35"
                      )}
                    >
                      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-200/15 blur-3xl" />
                      <div className="flex items-center justify-between gap-3 relative">
                        <div className="text-lg font-semibold">Premium Paket</div>
                        <GlowPill tone="gold">BEST VALUE</GlowPill>
                      </div>

                      <div className="mt-3 text-sm text-white/60 relative">
                        Maximaler Komfort • Free Merch • Top Experience
                      </div>

                      <Divider className="my-5" />

                      <ul className="space-y-2 text-sm text-white/70 relative">
                        {inclusions.premium.map((x) => (
                          <li key={x} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-200/70" />
                            <span>{x}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4 relative">
                        <div className="text-xs tracking-[0.22em] text-white/50">PREIS / PERSON</div>
                        <div className="mt-2 text-xl font-semibold">
                          CHF {moneyCHF(pricePerPersonCHF("premium", people))}
                        </div>
                        <div className="mt-1 text-xs text-white/50">
                          2–3 Personen: 450 • 4+ Personen: 350
                        </div>
                      </div>
                    </button>
                  </div>

                  <Divider />

                  {/* People + Date/Time */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <div className="text-xs tracking-[0.22em] text-white/45 mb-3">
                        PERSONEN (MIN. {BOOKING.minPeople} / MAX. {BOOKING.maxPeople})
                      </div>

                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setPeople((p) => clamp(p - 1, BOOKING.minPeople, BOOKING.maxPeople))}
                          className="h-14 w-14 rounded-2xl bg-white/10 hover:bg-white/15 transition text-xl"
                          aria-label="Personen reduzieren"
                        >
                          –
                        </button>

                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={peopleInput}
                          onChange={(e) => onPeopleTyping(e.target.value)}
                          onBlur={normalizePeopleOnBlur}
                          className={cn(
                            "h-14 w-28 rounded-2xl bg-black/45 border border-white/15",
                            "text-center text-lg outline-none focus:border-white/30 transition"
                          )}
                          aria-label="Personenanzahl"
                        />

                        <button
                          type="button"
                          onClick={() => setPeople((p) => clamp(p + 1, BOOKING.minPeople, BOOKING.maxPeople))}
                          className="h-14 w-14 rounded-2xl bg-white/10 hover:bg-white/15 transition text-xl"
                          aria-label="Personen erhöhen"
                        >
                          +
                        </button>
                      </div>

                      <div className="mt-3 text-xs text-white/45 leading-relaxed">
                        Tipp: Du kannst direkt tippen (z.B. 7). Außerhalb 2–13 wird automatisch korrigiert.
                      </div>
                    </div>

                    <div>
                      <div className="text-xs tracking-[0.22em] text-white/45 mb-3">DATUM & STARTZEIT</div>

                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="date"
                          value={date}
                          min={new Date().toISOString().split("T")[0]}
                          onChange={(e) => setDate(e.target.value)}
                          className="rounded-2xl bg-black/45 border border-white/15 px-4 py-4 outline-none focus:border-white/30 transition"
                        />
                        <select
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="rounded-2xl bg-black/45 border border-white/15 px-4 py-4 outline-none focus:border-white/30 transition"
                        >
                          <option value="09:00">09:00</option>
                          <option value="14:00">14:00</option>
                        </select>
                      </div>

                      <div className="mt-3 text-xs text-white/45 leading-relaxed">
                        Touren regulär: {BOOKING.regularDaysLabel}. Andere Tage → Anfrage möglich.
                      </div>
                    </div>
                  </div>

                  {/* Availability box */}
                  <div className="rounded-3xl border border-white/10 bg-black/30 p-6">
                    <div className="flex items-center justify-between">
                      <div className="text-xs tracking-[0.22em] text-white/45">VERFÜGBARKEIT</div>
                      <div className={cn("text-sm font-semibold", availabilityLabel.tone)}>{availabilityLabel.text}</div>
                    </div>

                    {!checking && availability && !availability.available && (
                      <div className="mt-3 text-sm text-white/70 leading-relaxed">
                        <span className="text-white/80">Hinweis:</span> {humanReason(availability.reason)}
                        {availability.allowedDays?.length ? (
                          <div className="mt-2 text-xs text-white/50">
                            Erlaubte Tage: {availability.allowedDays.join(", ")}
                          </div>
                        ) : null}
                        {availability.allowedTimes?.length ? (
                          <div className="mt-2 text-xs text-white/50">
                            Erlaubte Zeiten: {availability.allowedTimes.join(", ")}
                          </div>
                        ) : null}
                        {availability.canRequest ? (
                          <div className="mt-2 text-xs text-white/50">
                            Du kannst im letzten Schritt eine Anfrage senden.
                          </div>
                        ) : null}
                      </div>
                    )}

                    {availability && availability.available && (
                      <div className="mt-3 text-xs text-white/50">
                        Live geprüft. Plätze sind limitiert — wir empfehlen, früh zu buchen.
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <SecondaryButton onClick={() => setStep(1)}>Zurück</SecondaryButton>
                    <PrimaryButton disabled={!canStep2} onClick={() => setStep(3)}>
                      Weiter zu Kontakt
                    </PrimaryButton>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* STEP 3 — Contact */}
            {step === 3 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div>
                    <div className="text-xs tracking-[0.24em] text-white/50">STEP 3</div>
                    <div className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">
                      Deine Kontaktdaten
                    </div>
                    <div className="mt-3 text-sm text-white/60 leading-relaxed">
                      Für Bestätigung & Rückfragen. Keine Newsletter, kein Spam.
                    </div>
                  </div>

                  <Divider />

                  <div className="grid md:grid-cols-2 gap-4">
                    <Field
                      label="NAME"
                      value={name}
                      onChange={setName}
                      placeholder="Vor- und Nachname"
                      autoComplete="name"
                    />

                    <Field
                      label="E-MAIL"
                      value={email}
                      onChange={setEmail}
                      placeholder="name@email.com"
                      type="email"
                      autoComplete="email"
                    />

                    <Field
                      label="TELEFON (OPTIONAL)"
                      value={phone}
                      onChange={setPhone}
                      placeholder="+41 … / +49 …"
                      autoComplete="tel"
                      inputMode="tel"
                      className="md:col-span-2"
                    />
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-black/30 p-6">
                    <div className="text-xs tracking-[0.22em] text-white/45">WICHTIG</div>
                    <div className="mt-3 text-sm text-white/70 leading-relaxed">
                      Mindestalter: <span className="text-white/85">{BOOKING.minAge}+</span> •
                      Anzahlung: <span className="text-white/85">50%</span> • Restzahlung vor Ort.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <SecondaryButton onClick={() => setStep(2)}>Zurück</SecondaryButton>
                    <PrimaryButton disabled={!canStep3} onClick={() => setStep(4)}>
                      Weiter zur Zahlung
                    </PrimaryButton>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* STEP 4 — Summary & Payment */}
            {step === 4 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <div className="text-xs tracking-[0.24em] text-white/50">STEP 4</div>
                      <div className="mt-2 text-2xl md:text-4xl font-semibold tracking-tight">
                        Zusammenfassung & Zahlung
                      </div>
                      <div className="mt-3 text-sm text-white/60 leading-relaxed">
                        Sichere Stripe-Zahlung. 50% Anzahlung — Rest vor Ort.
                      </div>
                    </div>

                    <div className="hidden md:flex flex-col items-end gap-2">
                      <GlowPill tone="gold">SECURE</GlowPill>
                      <GlowPill tone="ice">STRIPE</GlowPill>
                    </div>
                  </div>

                  <Divider />

                  <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Tour</span>
                      <span className="text-white/90 font-semibold">{tour.title.de}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Paket</span>
                      <span className="text-white/90">{tier === "premium" ? "Premium" : "Basic"}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Datum</span>
                      <span className="text-white/90">
                        {date} • {time}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Personen</span>
                      <span className="text-white/90">{people}</span>
                    </div>

                    <Divider />

                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Preis / Person</span>
                      <span className="text-white/90">CHF {moneyCHF(per)}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Total</span>
                      <span className="text-white/90">CHF {moneyCHF(total)}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/75 font-semibold">Anzahlung (50%)</span>
                      <span className="text-white/95 font-semibold">CHF {moneyCHF(deposit)}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white/65">Rest vor Ort</span>
                      <span className="text-white/90">CHF {moneyCHF(restOnSite)}</span>
                    </div>

                    <Divider />

                    <div className="flex items-center justify-between">
                      <span className="text-white/55">Verfügbarkeit</span>
                      <span className={cn("font-semibold", availabilityLabel.tone)}>
                        {availabilityLabel.text}
                      </span>
                    </div>

                    {availability && !availability.available && (
                      <div className="text-xs text-white/50 leading-relaxed">
                        {humanReason(availability.reason)}
                      </div>
                    )}
                  </div>

                  {/* Terms */}
                  <label className="flex items-start gap-3 text-sm text-white/70 leading-relaxed">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1"
                    />
                    <span>
                      Ich akzeptiere die AGB von Imboden-Bike.ch.{" "}
                      <span className="text-white/50">
                        Kostenfreie Stornierung bis 48h vor Tourbeginn. Bei späterer Stornierung kann die Anzahlung
                        einbehalten werden.
                      </span>
                    </span>
                  </label>

                  {/* CTAs */}
                  <div className="grid md:grid-cols-2 gap-3">
                    <SecondaryButton onClick={() => setStep(3)}>Zurück</SecondaryButton>
                    <PrimaryButton disabled={!canPay || submitting} onClick={payDeposit}>
                      {submitting ? "Weiterleitung …" : "Jetzt buchen & 50% anzahlen"}
                    </PrimaryButton>
                  </div>

                  {/* Request fallback */}
                  {availability && availability.available === false && (
                    <a
                      href={inquiryHref}
                      className={cn(
                        "block w-full text-center rounded-2xl px-6 py-4 font-semibold transition",
                        canRequest
                          ? "bg-white/10 hover:bg-white/15 border border-white/10"
                          : "bg-white/5 text-white/40 border border-white/10 pointer-events-none"
                      )}
                    >
                      Stattdessen: Anfrage senden (auf Anfrage)
                    </a>
                  )}

                  {/* Booking steps text (your original, enterprise polished) */}
                  <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                    <div className="text-xs tracking-[0.22em] text-white/45">VERFÜGBARKEIT & BUCHUNG</div>
                    <ol className="mt-3 space-y-2 text-sm text-white/70 leading-relaxed list-decimal list-inside">
                      <li>Datum & Personen wählen (ab 16 Jahren), Kontaktdaten eingeben, Paket wählen.</li>
                      <li>„Jetzt buchen“ klicken, um 50% Anzahlung zu leisten. Restzahlung vor Ort.</li>
                      <li>Bestätigung per E-Mail prüfen.</li>
                    </ol>
                  </div>

                  {/* Heritage Seal */}
                  <div className="pt-8 flex flex-col items-center gap-4">
                    <div className="h-24 w-24 rounded-full border border-white/20 bg-white/5 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-[10px] tracking-[0.28em] text-white/40">EST.</div>
                        <div className="text-2xl font-semibold">{BRAND.since}</div>
                        <div className="text-[10px] tracking-[0.28em] text-white/40">{BRAND.location.toUpperCase()}</div>
                      </div>
                    </div>
                    <div className="text-xs text-white/45 text-center max-w-sm leading-relaxed">
                      Seit {BRAND.since} steht Imboden Bike für Premium-Erlebnisse im Lauterbrunnental — lokale Expertise,
                      höchste Sicherheitsstandards und persönliche Betreuung.
                    </div>
                  </div>

                  {/* FAQ */}
                  <div className="pt-10 space-y-3">
                    <div className="text-xs tracking-[0.22em] text-white/45">FAQ</div>
                    <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-4">
                      <div>
                        <div className="text-sm font-semibold">Welche Tage sind regulär buchbar?</div>
                        <div className="mt-1 text-sm text-white/65">
                          Regulär: {BOOKING.regularDaysLabel}. Außerhalb dieser Tage kannst du über „Anfrage senden“ buchen.
                        </div>
                      </div>
                      <Divider />
                      <div>
                        <div className="text-sm font-semibold">Was ist in den Paketen enthalten?</div>
                        <div className="mt-1 text-sm text-white/65">
                          Beide Pakete enthalten E-Bike, Guide, Helm sowie Snacks & Drinks. Premium enthält zusätzlich kostenloses
                          Souvenir T-Shirt & Bike Trikot (Basic: 20% Rabatt).
                        </div>
                      </div>
                      <Divider />
                      <div>
                        <div className="text-sm font-semibold">Wie läuft die Zahlung ab?</div>
                        <div className="mt-1 text-sm text-white/65">
                          Du zahlst 50% Anzahlung online via Stripe. Den Rest bezahlst du vor Ort.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom support */}
                  <div className="pt-6 text-xs text-white/45">
                    Support: <span className="text-white/70">{BOOKING.support.phone}</span> •{" "}
                    <span className="text-white/70">{BOOKING.support.email}</span>
                  </div>
                </div>
              </GlassCard>
            )}
          </div>

          {/* RIGHT — Summary sidebar (desktop) */}
          <div className="hidden lg:block">
            <div className="sticky top-8 space-y-4">
              <GlassCard>
                <div className="p-6">
                  <div className="text-xs tracking-[0.22em] text-white/45">DEINE AUSWAHL</div>
                  <div className="mt-3 text-lg font-semibold">{tour.title.de}</div>
                  <div className="mt-1 text-sm text-white/60">
                    {tour.duration.de} • {tour.difficulty.de} • {tour.distance}
                  </div>

                  <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/65">Paket</span>
                      <span className="text-white/90">{tier === "premium" ? "Premium" : "Basic"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/65">Datum</span>
                      <span className="text-white/90">{date} • {time}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/65">Personen</span>
                      <span className="text-white/90">{people}</span>
                    </div>

                    <Divider className="my-2" />

                    <div className="flex justify-between font-semibold">
                      <span className="text-white/70">Anzahlung</span>
                      <span className="text-white/90">CHF {moneyCHF(deposit)}</span>
                    </div>

                    <div className="flex justify-between text-xs">
                      <span className="text-white/45">Verfügbarkeit</span>
                      <span className={cn("font-semibold", availabilityLabel.tone)}>{availabilityLabel.text}</span>
                    </div>
                  </div>
                </div>
              </GlassCard>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-xs text-white/45 leading-relaxed">
                Tipp: Wenn dein Datum außerhalb {BOOKING.regularDaysLabel} liegt, kannst du im letzten Schritt eine Anfrage senden.
              </div>
            </div>
          </div>
        </div>

        {/* Sticky mobile bar */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/70 backdrop-blur-xl">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] tracking-[0.22em] text-white/45">ANZAHLUNG</div>
              <div className="text-base font-semibold truncate">CHF {moneyCHF(deposit)}</div>
              <div className="text-[11px] text-white/45 truncate">
                {tour.title.de} • {tier === "premium" ? "Premium" : "Basic"} • {people} Pers.
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                // mobile next logic respecting validation
                if (step === 1) setStep(2);
                else if (step === 2) {
                  if (canStep2) setStep(3);
                } else if (step === 3) {
                  if (canStep3) setStep(4);
                } else {
                  // step 4 -> pay
                  payDeposit();
                }
                requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
              }}
              className={cn(
                "shrink-0 rounded-2xl px-5 py-3 font-semibold transition",
                step === 2 && !canStep2 ? "bg-white/15 text-white/50" :
                step === 3 && !canStep3 ? "bg-white/15 text-white/50" :
                step === 4 && !canPay ? "bg-white/15 text-white/50" :
                "bg-white text-black hover:scale-[1.01] active:scale-[0.99]"
              )}
              disabled={(step === 2 && !canStep2) || (step === 3 && !canStep3) || (step === 4 && !canPay)}
            >
              {step < 4 ? "Weiter" : submitting ? "…" : "Buchen"}
            </button>
          </div>
        </div>

        {/* Spacer for sticky bar */}
        <div className="lg:hidden h-24" />
      </div>
    </main>
  );
}