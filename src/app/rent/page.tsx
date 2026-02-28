"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { RENTAL_ROWS } from "@/lib/products";

/* =====================================================================================
   Imboden Bike — Enterprise Rent Page (Stripe Checkout)
   File: src/app/rent/page.tsx

   Goals:
   - Stable, type-safe availability logic (no `ok` field, no TS overlap errors)
   - Stripe checkout start with strict URL validation (fix "expected pattern" issues)
   - Enterprise UX: validation, error surfaces, resilient UI, stable keys, safe guards
   ===================================================================================== */

/* =====================================================================================
   Types
   ===================================================================================== */

type Step = 1 | 2 | 3 | 4;
type Lang = "de" | "en";

type DurationKey = "h1" | "h2" | "h4" | "day1" | "after4pm";

type RentalRow = {
  category: { de: string; en: string };
  prices: Partial<Record<DurationKey, number>>;
};

type CatalogItem = {
  key: string;
  de: string;
  en: string;
  prices: Partial<Record<DurationKey, number>>;
  durations: DurationKey[];
  minPrice: number;
};

type CartLine = {
  categoryKey: string;
  categoryDE: string;
  categoryEN: string;
  duration: DurationKey;
  quantity: number;
  unitPriceCHF: number;
};

/**
 * AvailabilityResult MUST MATCH your API response style.
 * Your posted api route returns:
 *  - { available: true, reserved, capacity, date, time }
 *  - { available: false, reason, ... }
 */
type AvailabilityResult =
  | {
      available: true;
      reserved: number;
      capacity: number;
      date: string; // YYYY-MM-DD (Zurich)
      time: string; // HH:MM (Zurich)
    }
  | {
      available: false;
      reason: string;
      canRequest?: boolean;
      allowedDays?: string[];
      allowedTimes?: readonly string[];
      minPeople?: number;
      reserved?: number;
      capacity?: number;
      date?: string;
      time?: string;
    };

type StripeStartResult =
  | {
      ok: true;
      url: string;
      sessionId?: string | null;
    }
  | {
      ok: false;
      message?: string;
      error?: string;
      code?: string;
      details?: any;
    };

/* =====================================================================================
   Config
   ===================================================================================== */

const BRAND = {
  name: "Imboden Bike",
  location: "Lauterbrunnen",
  since: 1995,
  taglineDE: "Verleih & Ausstattung – perfekt für Lauterbrunnen.",
  taglineEN: "Rental & gear — perfect for Lauterbrunnen.",
  demoSupport: {
    phone: "+49 171 4178255",
    email: "max@artintelligence.ch",
  },
};

const HERO_IMAGE = "/rental.jpg";

/**
 * IMPORTANT: Adjust API paths if your backend uses different endpoints.
 */
const API = {
  availability: "/api/rent/availability",
  stripeStart: "/api/rent/stripe/start",
};

const RENT = {
  pickupLabelDE: "Abholung in Lauterbrunnen",
  pickupLabelEN: "Pickup in Lauterbrunnen",
  quantityMaxPerLine: 10,
  itemsMax: 12,
};

const PAYMENT = {
  required: true,
  headlineDE: "100% Vorauszahlung (No-Show Schutz)",
  headlineEN: "100% prepayment (no-show protection)",
  copyDE:
    "Damit deine Bikes garantiert reserviert bleiben, erfolgt die Zahlung online vollständig. So vermeiden wir No-Shows und halten Verfügbarkeiten fair.",
  copyEN:
    "To keep your bikes reserved for you, payment is completed online in full. This prevents no-shows and keeps availability fair.",
  fineprintDE:
    "Storno/Änderung: i.d.R. bis 24h vorher möglich (abhängig von Saison/Verfügbarkeit). Sehr kurzfristige Stornos können Gebühren auslösen.",
  fineprintEN:
    "Changes/cancellation: typically possible up to 24h before (season/availability dependent). Late cancellations may incur fees.",
  ctaDE: "Jetzt online bezahlen & reservieren",
  ctaEN: "Pay online & reserve now",
};

const DURATION_META: Record<
  DurationKey,
  { labelDE: string; labelEN: string; short: string; hintDE: string; hintEN: string; sort: number }
> = {
  h1: { labelDE: "1 Stunde", labelEN: "1 hour", short: "1h", hintDE: "Kurz & flexibel", hintEN: "Short & flexible", sort: 1 },
  h2: { labelDE: "2 Stunden", labelEN: "2 hours", short: "2h", hintDE: "Für kurze Touren", hintEN: "For short rides", sort: 2 },
  h4: { labelDE: "4 Stunden", labelEN: "4 hours", short: "4h", hintDE: "Halber Tag", hintEN: "Half day", sort: 3 },
  day1: { labelDE: "1 Tag", labelEN: "1 day", short: "1d", hintDE: "Ganzer Tag", hintEN: "Full day", sort: 4 },
  after4pm: { labelDE: "ab 16:00", labelEN: "after 16:00", short: "16+", hintDE: "Spätes Pickup", hintEN: "Late pickup", sort: 5 },
};

/* =====================================================================================
   Helpers
   ===================================================================================== */

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function moneyCHF(n: number) {
  const rounded = Math.round(n);
  return rounded.toLocaleString("de-CH", { maximumFractionDigits: 0 });
}

function slugKey(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function isDurationKey(v: any): v is DurationKey {
  return v === "h1" || v === "h2" || v === "h4" || v === "day1" || v === "after4pm";
}

function safeParseInt(v: string) {
  const cleaned = v.replace(/[^\d]/g, "");
  if (!cleaned) return null;
  const num = parseInt(cleaned, 10);
  return Number.isFinite(num) ? num : null;
}

function isValidEmail(email: string) {
  // robust but simple
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function normalizePhone(raw: string) {
  const s = raw.trim();
  if (!s) return "";
  return s.replace(/[^\d+]/g, "");
}

/**
 * Fix "The string did not match the expected pattern."
 * by validating the URL before using it or showing it.
 */
function safeUrl(input: string): string | null {
  try {
    const u = new URL(input);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * Type guard to fix TS overlap errors.
 * Use: if (isUnavailable(availability)) { availability.reason ... }
 */
function isUnavailable(a: AvailabilityResult | null | undefined): a is Extract<AvailabilityResult, { available: false }> {
  return !!a && a.available === false;
}

function isAvailable(a: AvailabilityResult | null | undefined): a is Extract<AvailabilityResult, { available: true }> {
  return !!a && a.available === true;
}

/* =====================================================================================
   Catalog
   ===================================================================================== */

function buildCatalog(rows: RentalRow[]): CatalogItem[] {
  const map = new Map<string, CatalogItem>();

  for (const r of rows) {
    const key = slugKey(r.category.en);
    const prices = r.prices ?? {};
    const durations = (Object.keys(prices) as DurationKey[])
      .filter((k) => isDurationKey(k) && typeof prices[k] === "number" && (prices[k] as number) > 0)
      .sort((a, b) => DURATION_META[a].sort - DURATION_META[b].sort);

    const minPrice = Math.min(
      ...durations.map((d) => (typeof prices[d] === "number" ? (prices[d] as number) : Infinity))
    );

    map.set(key, {
      key,
      de: r.category.de,
      en: r.category.en,
      prices,
      durations,
      minPrice: Number.isFinite(minPrice) ? minPrice : 0,
    });
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.minPrice !== b.minPrice) return a.minPrice - b.minPrice;
    return a.de.localeCompare(b.de, "de");
  });
}

/* =====================================================================================
   API Calls
   ===================================================================================== */

async function postJSON<T>(url: string, body: any): Promise<{ ok: true; data: T } | { ok: false; status: number; message: string; raw?: any }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const msg = json?.message || json?.error || `HTTP ${res.status}`;
      return { ok: false, status: res.status, message: msg, raw: json ?? text };
    }

    return { ok: true, data: json as T };
  } catch (e: any) {
    return { ok: false, status: 0, message: e?.message || "Network error", raw: e };
  }
}

async function checkAvailability(input: {
  dateISO: string;
  items: Array<{ categoryKey: string; duration: DurationKey; quantity: number }>;
}): Promise<AvailabilityResult | null> {
  // If you don't have a rent availability endpoint yet, return null (unknown).
  // But you DO have one for tours; you can create the equivalent for rent.
  const r = await postJSON<AvailabilityResult>(API.availability, input);
  if (!r.ok) {
    // unknown availability; do not break UX
    return null;
  }
  return r.data;
}

/* =====================================================================================
   UI Components (top-level to avoid remount bugs)
   ===================================================================================== */

function GlassCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-[0_0_0_1px_rgba(255,255,255,0.02)] overflow-hidden">
      {children}
    </div>
  );
}

function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-white/10", className)} />;
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] tracking-widest text-white/70">
      {children}
    </span>
  );
}

function PrimaryButton({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "w-full rounded-2xl px-6 py-4 font-semibold transition",
        "shadow-[0_18px_50px_rgba(0,0,0,0.45)]",
        disabled ? "bg-white/15 text-white/50 cursor-not-allowed" : "bg-white text-black hover:scale-[1.01] active:scale-[0.99]"
      )}
    >
      {children}
    </button>
  );
}

function PremiumPayButton({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "w-full rounded-2xl px-6 py-4 font-semibold transition relative overflow-hidden",
        "shadow-[0_22px_70px_rgba(0,0,0,0.55)]",
        disabled ? "bg-white/15 text-white/50 cursor-not-allowed" : "bg-white text-black hover:scale-[1.01] active:scale-[0.99]"
      )}
    >
      <span className="absolute inset-0 pointer-events-none opacity-70 bg-[radial-gradient(70%_80%_at_50%_0%,rgba(255,215,120,0.55),rgba(255,255,255,0))]" />
      <span className="relative">{children}</span>
    </button>
  );
}

function SecondaryButton({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full rounded-2xl px-6 py-4 bg-white/10 hover:bg-white/15 transition">
      {children}
    </button>
  );
}

function StepPill({ n, label, active }: { n: Step; label: string; active: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full px-3 py-2 border text-[11px] tracking-[0.24em] uppercase",
        active ? "border-white/25 bg-white/10 text-white" : "border-white/10 bg-white/5 text-white/50"
      )}
    >
      <span className={cn("inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px]", active ? "bg-white/15 text-white" : "bg-white/10 text-white/55")}>
        {n}
      </span>
      <span>{label}</span>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type,
  autoComplete,
  inputMode,
  className,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  inputMode?: any;
  className?: string;
  error?: string | null;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="text-[11px] tracking-[0.22em] text-white/45">{label}</div>
        {error ? <div className="text-[11px] text-red-200/90">{error}</div> : null}
      </div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type ?? "text"}
        autoComplete={autoComplete}
        inputMode={inputMode}
        className={cn(
          "w-full rounded-2xl bg-black/40 border px-5 py-4 outline-none transition",
          error ? "border-red-500/40 focus:border-red-500/60" : "border-white/15 focus:border-white/30"
        )}
      />
    </div>
  );
}

function DurationSelect({
  catalog,
  categoryKey,
  value,
  onChange,
  lang,
}: {
  catalog: CatalogItem[];
  categoryKey: string;
  value: DurationKey;
  onChange: (v: DurationKey) => void;
  lang: Lang;
}) {
  const cat = catalog.find((c) => c.key === categoryKey);
  const durations = cat?.durations ?? ["day1"];
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as DurationKey)}
      className="w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3 outline-none focus:border-white/30 transition"
    >
      {durations.map((d) => {
        const price = cat?.prices?.[d];
        const p = typeof price === "number" ? price : Number(price);
        const label = lang === "de" ? DURATION_META[d].labelDE : DURATION_META[d].labelEN;
        return (
          <option key={d} value={d}>
            {label} — CHF {moneyCHF(Number.isFinite(p) ? p : 0)}
          </option>
        );
      })}
    </select>
  );
}

/* =====================================================================================
   Page
   ===================================================================================== */

export default function RentPage() {
  const topRef = useRef<HTMLDivElement | null>(null);

  // language toggle (optional)
  const [lang, setLang] = useState<Lang>("de");

  const catalog = useMemo(() => buildCatalog(RENTAL_ROWS as unknown as RentalRow[]), []);

  const [step, setStep] = useState<Step>(1);

  const [date, setDate] = useState(() => {
    // tomorrow default
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().split("T")[0];
  });

  const pickupTimes = ["09:00", "10:00", "11:00", "14:00", "16:00"] as const;
  const [pickupTime, setPickupTime] = useState<(typeof pickupTimes)[number]>("09:00");

  // cart
  const [lines, setLines] = useState<CartLine[]>([]);
  const [query, setQuery] = useState("");

  // availability
  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);

  // contact
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // inline field errors
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [phoneErr, setPhoneErr] = useState<string | null>(null);

  // terms
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // submit / stripe
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [checkoutSessionId, setCheckoutSessionId] = useState<string | null>(null);

  // filtered catalog
  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((c) => c.de.toLowerCase().includes(q) || c.en.toLowerCase().includes(q));
  }, [catalog, query]);

  // dateISO
  const dateISO = useMemo(() => {
    if (!date) return "";
    // local date + time -> Date
    const dt = new Date(`${date}T${pickupTime}:00`);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toISOString();
  }, [date, pickupTime]);

  // totals
  const totals = useMemo(() => {
    const sub = lines.reduce((sum, l) => sum + l.unitPriceCHF * l.quantity, 0);
    return {
      totalCHF: Math.round(sub),
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
      lineCount: lines.length,
    };
  }, [lines]);

  // step guards
  const canStep1 = lines.length > 0 && totals.lineCount <= RENT.itemsMax;
  const canStep2 = Boolean(dateISO) && lines.length > 0;
  const canStep3 = name.trim().length >= 2 && isValidEmail(email);
  const canConfirm = canStep3 && acceptedTerms && totals.totalCHF > 0;

  function scrollTop() {
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function goTo(n: Step) {
    setStep(n);
    scrollTop();
  }

  function goPrev() {
    setStep((s) => (s > 1 ? ((s - 1) as Step) : s));
    scrollTop();
  }

  // add to cart
  function addCategoryToCart(categoryKey: string) {
    const cat = catalog.find((c) => c.key === categoryKey);
    if (!cat) return;

    const defaultDuration = cat.durations[0] ?? "day1";
    const raw = cat.prices[defaultDuration] ?? 0;
    const unit = typeof raw === "number" ? raw : Number(raw);

    setLines((prev) => {
      const idx = prev.findIndex((p) => p.categoryKey === categoryKey && p.duration === defaultDuration);
      const next = [...prev];

      if (idx >= 0) {
        next[idx] = {
          ...next[idx],
          quantity: clamp(next[idx].quantity + 1, 1, RENT.quantityMaxPerLine),
        };
        return mergeLines(next);
      }

      next.push({
        categoryKey,
        categoryDE: cat.de,
        categoryEN: cat.en,
        duration: defaultDuration,
        quantity: 1,
        unitPriceCHF: Number.isFinite(unit) ? unit : 0,
      });

      return mergeLines(next);
    });
  }

  function mergeLines(xs: CartLine[]) {
    const m = new Map<string, CartLine>();
    for (const l of xs) {
      const k = `${l.categoryKey}__${l.duration}`;
      const existing = m.get(k);
      if (!existing) m.set(k, { ...l });
      else m.set(k, { ...existing, quantity: clamp(existing.quantity + l.quantity, 1, RENT.quantityMaxPerLine) });
    }
    return Array.from(m.values());
  }

  function removeLine(categoryKey: string, duration: DurationKey) {
    setLines((prev) => prev.filter((x) => !(x.categoryKey === categoryKey && x.duration === duration)));
  }

  function updateLine(categoryKey: string, duration: DurationKey, patch: Partial<CartLine>) {
    setLines((prev) => {
      const copy = prev.map((x) => ({ ...x }));
      const idx = copy.findIndex((x) => x.categoryKey === categoryKey && x.duration === duration);
      if (idx < 0) return prev;

      const cur = copy[idx];
      const next: CartLine = { ...cur, ...patch };

      if (patch.duration && patch.duration !== cur.duration) {
        const cat = catalog.find((c) => c.key === cur.categoryKey);
        const p = cat?.prices?.[patch.duration];
        const unit = typeof p === "number" ? p : Number(p);
        next.unitPriceCHF = Number.isFinite(unit) ? unit : cur.unitPriceCHF;
      }

      next.quantity = clamp(next.quantity, 1, RENT.quantityMaxPerLine);

      // remove if invalid
      if (!next.duration) return prev;

      copy[idx] = next;
      return mergeLines(copy);
    });
  }

  // availability debounce
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      setErrorMsg(null);

      if (!dateISO || lines.length === 0) {
        setAvailability(null);
        return;
      }

      setChecking(true);
      const payload = {
        dateISO,
        items: lines.map((l) => ({ categoryKey: l.categoryKey, duration: l.duration, quantity: l.quantity })),
      };

      const result = await checkAvailability(payload);

      if (!alive) return;
      setAvailability(result);
      setChecking(false);
    }, 350);

    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [dateISO, lines]);

  // availability badge
  const availabilityBadge = useMemo(() => {
    if (checking) return { label: lang === "de" ? "prüfe …" : "checking …", tone: "text-white/70" };
    if (!availability) return { label: "—", tone: "text-white/45" };
    if (isAvailable(availability)) return { label: lang === "de" ? "verfügbar" : "available", tone: "text-emerald-300" };
    if (isUnavailable(availability)) return { label: lang === "de" ? "limitiert" : "limited", tone: "text-red-300" };
    return { label: "—", tone: "text-white/45" };
  }, [checking, availability, lang]);

  function humanReason(reason?: string) {
    if (!reason) return lang === "de" ? "Bitte Datum/Items prüfen." : "Please check date/items.";
    if (reason === "slot_full") return lang === "de" ? "Zeitfenster ist ausgebucht." : "Slot is full.";
    if (reason === "past_date") return lang === "de" ? "Datum liegt in der Vergangenheit." : "Date is in the past.";
    if (reason === "invalid_time_slot") return lang === "de" ? "Ungültige Abholzeit." : "Invalid pickup time.";
    if (reason === "outside_opening_hours") return lang === "de" ? "Außerhalb Öffnungszeiten." : "Outside opening hours.";
    if (reason === "outside_season") return lang === "de" ? "Außerhalb Saison." : "Outside season.";
    if (reason === "invalid_request") return lang === "de" ? "Ungültige Anfrage." : "Invalid request.";
    if (reason === "server_error") return lang === "de" ? "Serverfehler." : "Server error.";
    return reason;
  }

  function validateContact() {
    const n = name.trim();
    const e = email.trim();
    const p = normalizePhone(phone);

    const nErrLocal = n.length < 2 ? (lang === "de" ? "Bitte Vor- und Nachname eingeben." : "Please enter your full name.") : null;
    const eErrLocal = isValidEmail(e) ? null : (lang === "de" ? "Bitte eine gültige E-Mail eingeben." : "Please enter a valid email.");
    const pErrLocal = p && p.length < 8 ? (lang === "de" ? "Telefonnummer scheint zu kurz." : "Phone number looks too short.") : null;

    setNameErr(nErrLocal);
    setEmailErr(eErrLocal);
    setPhoneErr(pErrLocal);

    return !(nErrLocal || eErrLocal || pErrLocal);
  }

  async function startStripeCheckout() {
    setErrorMsg(null);
    setCheckoutUrl(null);
    setCheckoutSessionId(null);

    if (!validateContact()) {
      setErrorMsg(lang === "de" ? "Bitte prüfe deine Kontaktdaten." : "Please check your contact details.");
      return;
    }

    if (!canConfirm || lines.length === 0 || !dateISO) {
      setErrorMsg(lang === "de" ? "Bitte prüfe AGB, Datum und Auswahl." : "Please check terms, date and selection.");
      return;
    }

    // hard gate if availability says not available
    if (isUnavailable(availability)) {
      setErrorMsg(`${lang === "de" ? "Nicht verfügbar" : "Not available"}: ${humanReason(availability.reason)}`);
      return;
    }

    setSubmitting(true);

    const payload = {
      dateISO,
      items: lines.map((l) => ({
        categoryKey: l.categoryKey,
        duration: l.duration,
        quantity: l.quantity,
        unitPriceCHF: l.unitPriceCHF,
      })),
      customer: {
        name: name.trim(),
        email: email.trim(),
        phone: normalizePhone(phone) || undefined,
      },
      currency: "CHF",
      locale: lang === "de" ? "de" : "en",
      // you can also send success/cancel return URLs if backend uses them
      // successUrl: `${window.location.origin}/rent/success`,
      // cancelUrl: `${window.location.origin}/rent`,
    };

    const r = await postJSON<StripeStartResult>(API.stripeStart, payload);

    if (!r.ok) {
      setSubmitting(false);
      setErrorMsg(`${lang === "de" ? "Checkout Fehler" : "Checkout error"}: ${r.message}`);
      return;
    }

    const json = r.data;

    if (!json || json.ok !== true) {
      setSubmitting(false);
      const msg = (json as any)?.message || (json as any)?.error || (lang === "de" ? "Checkout konnte nicht gestartet werden." : "Checkout could not be started.");
      setErrorMsg(msg);
      return;
    }

    // validate URL
    const url = safeUrl(json.url);
    if (!url) {
      setSubmitting(false);
      setErrorMsg(lang === "de" ? "Ungültige Checkout-URL vom Server." : "Invalid checkout URL from server.");
      return;
    }

    setCheckoutUrl(url);
    setCheckoutSessionId(json.sessionId ?? null);

    // redirect (enterprise default)
    window.location.assign(url);
  }

  /* =====================================================================================
     Render
     ===================================================================================== */

  return (
    <main className="min-h-screen text-white bg-black">
      {/* Cinematic background */}
      <div className="pointer-events-none fixed inset-0 opacity-[0.92]">
        <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_0%,rgba(255,255,255,0.10),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_0%_10%,rgba(255,210,120,0.12),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_35%,rgba(120,180,255,0.08),rgba(0,0,0,0))]" />
      </div>

      <div ref={topRef} className="relative mx-auto max-w-6xl px-6 py-10 md:py-16">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="text-xs tracking-[0.28em] text-white/50">
            {BRAND.name.toUpperCase()} • SEIT {BRAND.since} • {BRAND.location.toUpperCase()}
          </div>

          <div className="flex items-center gap-2">
            <Badge>RENT</Badge>
            <button
              type="button"
              onClick={() => setLang((l) => (l === "de" ? "en" : "de"))}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] tracking-widest text-white/70 hover:bg-white/10 transition"
            >
              {lang === "de" ? "DE" : "EN"}
            </button>
          </div>
        </div>

        {/* Steps */}
        <div className="mt-8 flex flex-wrap gap-2">
          <StepPill n={1} label={lang === "de" ? "AUSWAHL" : "SELECT"} active={step === 1} />
          <StepPill n={2} label={lang === "de" ? "DETAILS" : "DETAILS"} active={step === 2} />
          <StepPill n={3} label={lang === "de" ? "KONTAKT" : "CONTACT"} active={step === 3} />
          <StepPill n={4} label={lang === "de" ? "CHECKOUT" : "CHECKOUT"} active={step === 4} />
        </div>

        {errorMsg && (
          <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
            {errorMsg}
          </div>
        )}

        {/* Layout */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* LEFT */}
          <div className="space-y-6">
            {/* Hero */}
            <GlassCard>
              <div className="relative h-[220px] md:h-[260px]">
                <Image src={HERO_IMAGE} alt="Imboden Bike Rent" fill className="object-cover" priority />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />
                <div className="absolute inset-0 p-7 md:p-10 flex flex-col justify-end">
                  <div className="text-xs tracking-[0.28em] text-white/55">IMBODEN • RENT • PREMIUM</div>
                  <div className="mt-2 text-2xl md:text-4xl font-semibold tracking-tight">
                    {lang === "de" ? "Bike Verleih in Lauterbrunnen" : "Bike rental in Lauterbrunnen"}
                  </div>
                  <div className="mt-3 text-sm md:text-base text-white/65 max-w-2xl leading-relaxed">
                    {lang === "de" ? "Wähle Bike, Dauer & Datum — Reservierung per Stripe Checkout." : "Choose bike, duration & date — reserve via Stripe Checkout."}{" "}
                    <span className="text-white/80 font-medium">{lang === "de" ? "100% Vorauszahlung." : "100% prepayment."}</span>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* STEP 1 */}
            {step === 1 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div>
                    <div className="text-xs tracking-[0.24em] text-white/50">STEP 1</div>
                    <div className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">
                      {lang === "de" ? "Wähle dein Bike & Zubehör" : "Choose bike & gear"}
                    </div>
                    <div className="mt-3 text-sm text-white/60 leading-relaxed">
                      {lang === "de"
                        ? "Premium Verleih — mehrere Kategorien kombinierbar."
                        : "Premium rental — combine multiple categories."}
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="space-y-2 md:col-span-2">
                      <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "SUCHE" : "SEARCH"}</div>
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={lang === "de" ? "z.B. E-Bike, Kids, Trailer …" : "e.g. e-bike, kids, trailer …"}
                        className="w-full rounded-2xl bg-black/40 border border-white/15 px-5 py-4 outline-none focus:border-white/30 transition"
                      />
                    </div>

                    <div className="md:col-span-2 rounded-3xl border border-white/10 bg-black/30 p-5 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "DEIN WARENKORB" : "YOUR CART"}</div>
                        <div className="mt-1 text-sm text-white/70">
                          {lines.length === 0
                            ? lang === "de" ? "Noch keine Auswahl" : "No items yet"
                            : `${totals.lineCount} ${lang === "de" ? "Position(en)" : "line(s)"} • ${totals.itemCount} ${lang === "de" ? "Stück" : "items"}`}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] tracking-[0.22em] text-white/45">TOTAL</div>
                        <div className="mt-1 text-base font-semibold">CHF {moneyCHF(totals.totalCHF)}</div>
                      </div>
                    </div>
                  </div>

                  <Divider />

                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredCatalog.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => addCategoryToCart(c.key)}
                        className={cn(
                          "text-left rounded-3xl border transition overflow-hidden group",
                          "border-white/10 bg-black/30 hover:bg-black/35 hover:border-white/20"
                        )}
                      >
                        <div className="p-6">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="text-lg font-semibold">{lang === "de" ? c.de : c.en}</div>
                              <div className="mt-2 text-sm text-white/60">
                                {lang === "de" ? "ab" : "from"} CHF {moneyCHF(c.minPrice)} •{" "}
                                {c.durations.length ? `${c.durations.length} ${lang === "de" ? "Optionen" : "options"}` : lang === "de" ? "Preise verfügbar" : "pricing"}
                              </div>
                            </div>
                            <div className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] tracking-widest text-white/70 group-hover:bg-white/10">
                              {lang === "de" ? "HINZUFÜGEN" : "ADD"}
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            {c.durations.slice(0, 4).map((d) => (
                              <span key={d} className="text-[11px] rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-white/60">
                                {DURATION_META[d].short} • CHF {moneyCHF(c.prices[d] as number)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>

                  <Divider />

                  <div className="grid grid-cols-2 gap-3">
                    <SecondaryButton onClick={() => { /* intentionally no-op */ }}>
                      {lang === "de" ? "Zurück" : "Back"}
                    </SecondaryButton>
                    <PrimaryButton disabled={!canStep1} onClick={() => goTo(2)}>
                      {lang === "de" ? "Weiter" : "Next"}
                    </PrimaryButton>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div>
                    <div className="text-xs tracking-[0.24em] text-white/50">STEP 2</div>
                    <div className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">
                      {lang === "de" ? "Details & Datum" : "Details & date"}
                    </div>
                    <div className="mt-3 text-sm text-white/60 leading-relaxed">
                      {lang === "de"
                        ? "Setze Dauer & Menge. Verfügbarkeit wird geprüft (best effort)."
                        : "Set duration & quantity. Availability is checked (best effort)."}
                    </div>
                  </div>

                  <Divider />

                  <div className="space-y-4">
                    {lines.length === 0 ? (
                      <div className="rounded-3xl border border-white/10 bg-black/30 p-6 text-sm text-white/60">
                        {lang === "de" ? "Keine Auswahl. Bitte gehe zurück." : "No items. Please go back."}
                      </div>
                    ) : (
                      lines.map((l) => {
                        const stableKey = `${l.categoryKey}__${l.duration}`;
                        const maxQty = RENT.quantityMaxPerLine;

                        return (
                          <div key={stableKey} className="rounded-3xl border border-white/10 bg-black/30 p-6">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="text-lg font-semibold">{lang === "de" ? l.categoryDE : l.categoryEN}</div>
                                <div className="mt-1 text-sm text-white/60">
                                  CHF {moneyCHF(l.unitPriceCHF)} / {DURATION_META[l.duration].short}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeLine(l.categoryKey, l.duration)}
                                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] tracking-widest text-white/60 hover:bg-white/10"
                              >
                                {lang === "de" ? "ENTFERNEN" : "REMOVE"}
                              </button>
                            </div>

                            <div className="mt-5 grid md:grid-cols-[1fr_180px] gap-3">
                              <div className="space-y-2">
                                <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "DAUER" : "DURATION"}</div>
                                <DurationSelect
                                  catalog={catalog}
                                  categoryKey={l.categoryKey}
                                  value={l.duration}
                                  onChange={(v) => updateLine(l.categoryKey, l.duration, { duration: v })}
                                  lang={lang}
                                />
                              </div>

                              <div className="space-y-2">
                                <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "MENGE" : "QTY"}</div>
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => updateLine(l.categoryKey, l.duration, { quantity: l.quantity - 1 })}
                                    className="h-12 w-12 rounded-2xl bg-white/10 hover:bg-white/15 transition text-lg"
                                    aria-label={lang === "de" ? "Menge reduzieren" : "Decrease quantity"}
                                  >
                                    –
                                  </button>

                                  <input
                                    value={String(l.quantity)}
                                    onChange={(e) => {
                                      const n = safeParseInt(e.target.value);
                                      if (n === null) return;
                                      updateLine(l.categoryKey, l.duration, { quantity: clamp(n, 1, maxQty) });
                                    }}
                                    onBlur={() => updateLine(l.categoryKey, l.duration, { quantity: clamp(l.quantity, 1, maxQty) })}
                                    inputMode="numeric"
                                    className="h-12 w-20 text-center rounded-2xl bg-black/40 border border-white/15 focus:border-white/30 outline-none transition"
                                  />

                                  <button
                                    type="button"
                                    onClick={() => updateLine(l.categoryKey, l.duration, { quantity: l.quantity + 1 })}
                                    className="h-12 w-12 rounded-2xl bg-white/10 hover:bg-white/15 transition text-lg"
                                    aria-label={lang === "de" ? "Menge erhöhen" : "Increase quantity"}
                                  >
                                    +
                                  </button>
                                </div>
                                <div className="text-[11px] text-white/45">{lang === "de" ? "Max" : "Max"} {maxQty} / {lang === "de" ? "Position" : "line"}</div>
                              </div>
                            </div>

                            <Divider className="my-5" />

                            <div className="flex items-center justify-between text-sm">
                              <span className="text-white/60">{lang === "de" ? "Zwischensumme" : "Subtotal"}</span>
                              <span className="text-white/90 font-semibold">CHF {moneyCHF(l.unitPriceCHF * l.quantity)}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "DATUM & ABHOLZEIT" : "DATE & PICKUP TIME"}</div>
                      <div className={cn("text-sm font-semibold", availabilityBadge.tone)}>{availabilityBadge.label}</div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "DATUM" : "DATE"}</div>
                        <input
                          type="date"
                          value={date}
                          min={new Date().toISOString().split("T")[0]}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3 outline-none focus:border-white/30 transition"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "ABHOLZEIT" : "PICKUP TIME"}</div>
                        <select
                          value={pickupTime}
                          onChange={(e) => setPickupTime(e.target.value as any)}
                          className="w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3 outline-none focus:border-white/30 transition"
                        >
                          {pickupTimes.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* ✅ Correct block — NO TS overlap errors */}
                    {!checking && isUnavailable(availability) && (
                      <div className="mt-2 text-sm text-white/70">
                        <span className="text-white/85 font-medium">{lang === "de" ? "Hinweis:" : "Note:"}</span>{" "}
                        {humanReason(availability.reason)}
                      </div>
                    )}

                    <div className="text-xs text-white/50 leading-relaxed">
                      {(lang === "de" ? RENT.pickupLabelDE : RENT.pickupLabelEN)} •{" "}
                      {lang === "de" ? PAYMENT.headlineDE : PAYMENT.headlineEN}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <SecondaryButton onClick={goPrev}>{lang === "de" ? "Zurück" : "Back"}</SecondaryButton>
                    <PrimaryButton disabled={!canStep2} onClick={() => goTo(3)}>
                      {lang === "de" ? "Weiter zu Kontakt" : "Next: contact"}
                    </PrimaryButton>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div>
                    <div className="text-xs tracking-[0.24em] text-white/50">STEP 3</div>
                    <div className="mt-2 text-2xl md:text-3xl font-semibold tracking-tight">
                      {lang === "de" ? "Deine Kontaktdaten" : "Your contact details"}
                    </div>
                    <div className="mt-3 text-sm text-white/60 leading-relaxed">
                      {lang === "de"
                        ? "Für Zahlungslink & Reservierungsbestätigung. Keine Newsletter."
                        : "For payment & reservation confirmation. No newsletters."}
                    </div>
                  </div>

                  <Divider />

                  <div className="grid md:grid-cols-2 gap-4">
                    <Field
                      label={lang === "de" ? "NAME" : "NAME"}
                      value={name}
                      onChange={(v) => { setName(v); if (nameErr) setNameErr(null); }}
                      placeholder={lang === "de" ? "Vor- und Nachname" : "Full name"}
                      autoComplete="name"
                      error={nameErr}
                    />
                    <Field
                      label={lang === "de" ? "E-MAIL" : "EMAIL"}
                      value={email}
                      onChange={(v) => { setEmail(v); if (emailErr) setEmailErr(null); }}
                      placeholder="name@email.com"
                      type="email"
                      autoComplete="email"
                      error={emailErr}
                    />
                    <Field
                      label={lang === "de" ? "TELEFON (OPTIONAL)" : "PHONE (optional)"}
                      value={phone}
                      onChange={(v) => { setPhone(v); if (phoneErr) setPhoneErr(null); }}
                      placeholder="+41 … / +49 …"
                      autoComplete="tel"
                      inputMode="tel"
                      className="md:col-span-2"
                      error={phoneErr}
                    />
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-black/30 p-6">
                    <div className="text-[11px] tracking-[0.22em] text-white/45">
                      {(lang === "de" ? PAYMENT.headlineDE : PAYMENT.headlineEN).toUpperCase()}
                    </div>
                    <div className="mt-3 text-sm text-white/70 leading-relaxed">{lang === "de" ? PAYMENT.copyDE : PAYMENT.copyEN}</div>
                    <div className="mt-3 text-xs text-white/50 leading-relaxed">{lang === "de" ? PAYMENT.fineprintDE : PAYMENT.fineprintEN}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <SecondaryButton onClick={goPrev}>{lang === "de" ? "Zurück" : "Back"}</SecondaryButton>
                    <PrimaryButton disabled={!canStep3} onClick={() => goTo(4)}>
                      {lang === "de" ? "Weiter zu Checkout" : "Next: checkout"}
                    </PrimaryButton>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <GlassCard>
                <div className="p-7 md:p-10 space-y-8">
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <div className="text-xs tracking-[0.24em] text-white/50">STEP 4</div>
                      <div className="mt-2 text-2xl md:text-4xl font-semibold tracking-tight">
                        {lang === "de" ? "Checkout & Vorauszahlung" : "Checkout & prepayment"}
                      </div>
                      <div className="mt-3 text-sm text-white/60 leading-relaxed">
                        {lang === "de"
                          ? "Reservierung wird erst verbindlich nach erfolgreicher Zahlung."
                          : "Reservation is confirmed only after successful payment."}
                      </div>
                    </div>

                    <div className="hidden md:flex flex-col items-end gap-2">
                      <Badge>STRIPE</Badge>
                      <Badge>NO-SHOW SAFE</Badge>
                    </div>
                  </div>

                  <Divider />

                  <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">{lang === "de" ? "Datum" : "Date"}</span>
                      <span className="text-white/90 font-semibold">{date} • {pickupTime}</span>
                    </div>

                    <Divider />

                    <div className="space-y-3">
                      {lines.map((l) => (
                        <div key={`${l.categoryKey}__${l.duration}`} className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-white/90 font-semibold truncate">{lang === "de" ? l.categoryDE : l.categoryEN}</div>
                            <div className="text-xs text-white/55">
                              {(lang === "de" ? DURATION_META[l.duration].labelDE : DURATION_META[l.duration].labelEN)} • CHF {moneyCHF(l.unitPriceCHF)} / {lang === "de" ? "Einheit" : "unit"}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-white/80 text-sm">× {l.quantity}</div>
                            <div className="text-white/95 font-semibold">CHF {moneyCHF(l.unitPriceCHF * l.quantity)}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Divider />

                    <div className="flex items-center justify-between">
                      <span className="text-white/60">{lang === "de" ? "Total (Vorauszahlung)" : "Total (prepayment)"}</span>
                      <span className="text-white/95 font-semibold">CHF {moneyCHF(totals.totalCHF)}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/45">{lang === "de" ? "Verfügbarkeit" : "Availability"}</span>
                      <span className={cn("font-semibold", availabilityBadge.tone)}>{availabilityBadge.label}</span>
                    </div>

                    {/* ✅ Correct block — no TS errors */}
                    {isUnavailable(availability) && (
                      <div className="text-xs text-white/55">{humanReason(availability.reason)}</div>
                    )}
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                    <div className="text-[11px] tracking-[0.22em] text-white/45">
                      {(lang === "de" ? PAYMENT.headlineDE : PAYMENT.headlineEN).toUpperCase()}
                    </div>
                    <div className="mt-3 text-sm text-white/70 leading-relaxed">{lang === "de" ? PAYMENT.copyDE : PAYMENT.copyEN}</div>
                    <div className="mt-3 text-xs text-white/50 leading-relaxed">{lang === "de" ? PAYMENT.fineprintDE : PAYMENT.fineprintEN}</div>
                  </div>

                  <label className="flex items-start gap-3 text-sm text-white/70 leading-relaxed">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1"
                    />
                    <span>
                      {lang === "de"
                        ? "Ich akzeptiere die AGB und bestätige die Vorauszahlung."
                        : "I accept the terms and confirm the prepayment."}{" "}
                      <span className="text-white/50">
                        {lang === "de" ? "Reservierung gilt erst nach erfolgreicher Zahlung." : "Reservation is valid only after payment."}
                      </span>
                    </span>
                  </label>

                  <div className="grid md:grid-cols-2 gap-3">
                    <SecondaryButton onClick={goPrev}>{lang === "de" ? "Zurück" : "Back"}</SecondaryButton>
                    <PremiumPayButton disabled={!canConfirm || submitting} onClick={startStripeCheckout}>
                      {submitting ? (lang === "de" ? "Starte Checkout …" : "Starting checkout …") : (lang === "de" ? PAYMENT.ctaDE : PAYMENT.ctaEN)}
                    </PremiumPayButton>
                  </div>

                  {/* Optional: show fallback URL if redirect blocked */}
                  {checkoutUrl && (
                    <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-6">
                      <div className="text-[11px] tracking-[0.22em] text-emerald-100/80">{lang === "de" ? "ZAHLUNGSLINK" : "PAYMENT LINK"}</div>
                      <div className="mt-2 text-sm text-emerald-50/90">
                        {lang === "de" ? "Falls die Weiterleitung nicht klappt, öffne den Link:" : "If redirect fails, open the link:"}
                      </div>
                      <a
                        href={checkoutUrl}
                        className="mt-3 inline-flex items-center justify-center rounded-2xl bg-white text-black px-5 py-3 font-semibold"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {lang === "de" ? "Zahlung öffnen" : "Open payment"}
                      </a>
                      {checkoutSessionId ? (
                        <div className="mt-3 text-xs text-emerald-100/70">Session: {checkoutSessionId}</div>
                      ) : null}
                    </div>
                  )}

                  <div className="pt-6 text-xs text-white/45">
                    Support: <span className="text-white/70">{BRAND.demoSupport.phone}</span> •{" "}
                    <span className="text-white/70">{BRAND.demoSupport.email}</span>
                  </div>
                </div>
              </GlassCard>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="hidden lg:block">
            <div className="sticky top-8 space-y-4">
              <GlassCard>
                <div className="p-6">
                  <div className="text-[11px] tracking-[0.22em] text-white/45">{lang === "de" ? "DEINE AUSWAHL" : "YOUR SELECTION"}</div>

                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/60">{lang === "de" ? "Datum" : "Date"}</span>
                      <span className="text-white/90">{date} • {pickupTime}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-white/60">{lang === "de" ? "Positionen" : "Lines"}</span>
                      <span className="text-white/90">{totals.lineCount}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-white/60">{lang === "de" ? "Stück" : "Items"}</span>
                      <span className="text-white/90">{totals.itemCount}</span>
                    </div>

                    <Divider className="my-2" />

                    <div className="flex justify-between font-semibold">
                      <span className="text-white/70">Total</span>
                      <span className="text-white/95">CHF {moneyCHF(totals.totalCHF)}</span>
                    </div>

                    <div className="flex justify-between text-xs">
                      <span className="text-white/45">{lang === "de" ? "Verfügbarkeit" : "Availability"}</span>
                      <span className={cn("font-semibold", availabilityBadge.tone)}>{availabilityBadge.label}</span>
                    </div>

                    {isUnavailable(availability) ? (
                      <div className="pt-2 text-xs text-white/55">{humanReason(availability.reason)}</div>
                    ) : null}
                  </div>

                  {lines.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {lines.slice(0, 6).map((l) => (
                        <div key={`${l.categoryKey}__${l.duration}`} className="flex justify-between text-xs text-white/55">
                          <span className="truncate max-w-[180px]">{lang === "de" ? l.categoryDE : l.categoryEN}</span>
                          <span>× {l.quantity}</span>
                        </div>
                      ))}
                      {lines.length > 6 && <div className="text-xs text-white/40">+ {lines.length - 6} …</div>}
                    </div>
                  )}
                </div>
              </GlassCard>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-xs text-white/45 leading-relaxed">
                {lang === "de"
                  ? "Tipp: Vorauszahlung schützt deine Reservation — besonders in Spitzenzeiten."
                  : "Tip: Prepayment protects your reservation — especially in peak season."}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky mobile bar */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-black/70 backdrop-blur-xl">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] tracking-[0.22em] text-white/45">TOTAL</div>
              <div className="text-base font-semibold truncate">CHF {moneyCHF(totals.totalCHF)}</div>
              <div className="text-[11px] text-white/45 truncate">
                {totals.lineCount} {lang === "de" ? "Pos." : "lines"} • {totals.itemCount} {lang === "de" ? "Stück" : "items"} • {availabilityBadge.label}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (step === 1) goTo(2);
                else if (step === 2) {
                  if (canStep2) goTo(3);
                } else if (step === 3) {
                  if (canStep3) goTo(4);
                } else {
                  startStripeCheckout();
                }
                scrollTop();
              }}
              className={cn(
                "shrink-0 rounded-2xl px-5 py-3 font-semibold transition",
                (step === 1 && !canStep1) || (step === 2 && !canStep2) || (step === 3 && !canStep3) || (step === 4 && !canConfirm) || submitting
                  ? "bg-white/15 text-white/50 cursor-not-allowed"
                  : "bg-white text-black hover:scale-[1.01] active:scale-[0.99]"
              )}
              disabled={
                (step === 1 && !canStep1) ||
                (step === 2 && !canStep2) ||
                (step === 3 && !canStep3) ||
                (step === 4 && !canConfirm) ||
                submitting
              }
            >
              {step < 4 ? (lang === "de" ? "Weiter" : "Next") : submitting ? "…" : (lang === "de" ? "Bezahlen" : "Pay")}
            </button>
          </div>
        </div>

        <div className="lg:hidden h-24" />
      </div>
    </main>
  );
}