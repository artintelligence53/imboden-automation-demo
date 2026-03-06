import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { RENTAL_ROWS } from "@/lib/products";

export const runtime = "nodejs";

/**
 * Imboden Bike — Rentals Create (Enterprise)
 *
 * Ziel:
 *  - Validiert Rental-Buchung (ohne Payment; "Pay on pickup")
 *  - Prüft Inventar pro Kategorie für das gewählte Datum (Zurich local day)
 *  - Erstellt pro Item eine Booking-Row (wie bisher)
 *
 * Contract (Request):
 *  {
 *    date: "YYYY-MM-DD" | ISO string,
 *    items: [{ categoryKey: string, duration: "h1"|"h2"|"h4"|"day1"|"after4pm", quantity: number }],
 *    customer: { name: string, email: string, phone?: string }
 *  }
 *
 * Response:
 *  - 200 { ok:true, bookingIds:string[], summary:{ totalCHF, dateLocal, itemCount } }
 *  - 400/409/500 { ok:false, code:string, message:string, details?:any }
 */

// -----------------------------
// Types
// -----------------------------

type DurationKey = "h1" | "h2" | "h4" | "day1" | "after4pm";

type IncomingItem = {
  categoryKey?: unknown;
  duration?: unknown;
  quantity?: unknown;
};

type IncomingBody = {
  date?: unknown;
  items?: unknown;
  customer?: unknown;
};

type Customer = {
  name: string;
  email: string;
  phone: string | null;
};

type NormalizedItem = {
  categoryKey: string;
  duration: DurationKey;
  quantity: number;
  unitPriceCHF: number;
  totalCHF: number;
  stock: number;
  // optional: for UI/debug
  labelDE?: string;
  labelEN?: string;
};

type ErrorPayload = {
  ok: false;
  code: string;
  message: string;
  details?: unknown;
};

type OkPayload = {
  ok: true;
  bookingIds: string[];
  summary: {
    dateLocal: string; // YYYY-MM-DD in Zurich
    itemCount: number;
    totalCHF: number;
  };
};

// -----------------------------
// Helpers: Response / Error
// -----------------------------

function jsonError(status: number, code: string, message: string, details?: unknown) {
  const payload: ErrorPayload = { ok: false, code, message, details };
  return NextResponse.json(payload, { status });
}

function jsonOk(payload: OkPayload) {
  return NextResponse.json(payload, { status: 200 });
}

// -----------------------------
// Helpers: Sanitizing
// -----------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asString(v: unknown) {
  return typeof v === "string" ? v : "";
}

function normalizeEmail(v: unknown) {
  return asString(v).trim();
}

function normalizeName(v: unknown) {
  return asString(v).trim();
}

function normalizePhone(v: unknown) {
  const s = asString(v).trim();
  return s.length ? s : null;
}

function toInt(v: unknown) {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
}

function isDurationKey(v: unknown): v is DurationKey {
  return v === "h1" || v === "h2" || v === "h4" || v === "day1" || v === "after4pm";
}

// -----------------------------
// Business: Keys / Catalog
// -----------------------------

function slugKey(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Catalog builder:
 * RENTAL_ROWS kommt aus products; wir mappen category.en -> slug.
 * Du verwendest categoryKey bereits im UI; dieses Mapping muss 1:1 matchen.
 */
function buildCatalog() {
  const map = new Map<string, any>();
  for (const row of RENTAL_ROWS) {
    const key = slugKey(row.category.en);
    map.set(key, row);
  }
  return map;
}

// -----------------------------
// Business: Inventory Strategy
// -----------------------------

/**
 * Enterprise Inventory:
 * - Default stock, falls Kategorie nicht explizit gesetzt ist.
 * - Override pro Kategorie möglich.
 *
 * Später (perfekt):
 * - in DB (RentalInventory table)
 * - pro Season
 * - pro Bike-Station
 */
const DEFAULT_STOCK = 10;

const RENTAL_INVENTORY: Record<string, number> = {
  mtb_hardtail: 10,
  mtb_full_suspension: 10,
  road_gravel_bike: 10,
  e_bike_city_bike: 10,
  e_bike_hardtail: 10,
  e_bike_full_suspension: 10,
  kids_bikes: 10,
  trailer_follow_me: 10,
};

function getStockForCategory(categoryKey: string) {
  const v = RENTAL_INVENTORY[categoryKey];
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return Math.trunc(v);
  return DEFAULT_STOCK;
}

// -----------------------------
// Business: Zurich Date Window
// -----------------------------

const TZ = "Europe/Zurich";

/**
 * NUR für das Tagesfenster (00:00 bis 00:00 nächster Tag) in Europe/Zurich.
 * Wir vermeiden UTC-day Bugs (die dir sonst Inventar falsch berechnen).
 */
function zurichDayBoundsFromInput(dateInput: string) {
  // akzeptiert "YYYY-MM-DD" ODER ISO.
  // Wenn ISO: wir nehmen den Zurich-Tag dieses Instants.
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;

  const yyyyMmDd = toISODateZurich(d); // Zurich local date for this instant
  const start = zurichLocalToDate(yyyyMmDd, "00:00");
  const end = zurichLocalToDate(nextDayISO(yyyyMmDd), "00:00");
  return { start, end, dateLocal: yyyyMmDd };
}

/**
 * Format ISO YYYY-MM-DD (Zurich) — robust via Intl.
 */
function toISODateZurich(d: Date) {
  const fmt = new Intl.DateTimeFormat("de-CH", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(d);
  const rec: Record<string, string> = {};
  for (const p of parts) if (p.type !== "literal") rec[p.type] = p.value;
  const y = rec.year ?? "1970";
  const m = rec.month ?? "01";
  const day = rec.day ?? "01";
  return `${y}-${m}-${day}`;
}

/**
 * Convert Zurich local date+time to real Date instant.
 * Minimal, ausreichend für "00:00" & day bounds.
 */
function zurichLocalToDate(dateYYYYMMDD: string, timeHHMM: string) {
  const [y, m, d] = dateYYYYMMDD.split("-").map(Number);
  const [hh, mm] = timeHHMM.split(":").map(Number);
  // approx UTC components
  const approxUTC = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));

  // get Zurich wall time of approx
  const parts = new Intl.DateTimeFormat("de-CH", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(approxUTC);

  const rec: Record<string, string> = {};
  for (const p of parts) if (p.type !== "literal") rec[p.type] = p.value;

  const gotH = Number(rec.hour ?? hh);
  const gotM = Number(rec.minute ?? mm);

  const desired = hh * 60 + mm;
  const got = gotH * 60 + gotM;
  const diff = got - desired; // DST shifts

  return new Date(approxUTC.getTime() - diff * 60_000);
}

function nextDayISO(yyyyMmDd: string) {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)); // midday stable
  dt.setUTCDate(dt.getUTCDate() + 1);
  // convert back to YYYY-MM-DD in UTC *components* (safe for day increment)
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

// -----------------------------
// Pricing (from RENTAL_ROWS)
// -----------------------------

function getUnitPriceCHF(row: any, duration: DurationKey) {
  const p = row?.prices?.[duration];
  const n = typeof p === "number" ? p : Number(p);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

// -----------------------------
// Main Route
// -----------------------------

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as IncomingBody;

    // 1) Validate date
    const dateStr = asString(body?.date).trim();
    if (!dateStr) {
      return jsonError(400, "DATE_REQUIRED", "date ist erforderlich (YYYY-MM-DD oder ISO).");
    }

    const bounds = zurichDayBoundsFromInput(dateStr);
    if (!bounds) {
      return jsonError(400, "DATE_INVALID", "Ungültiges Datum.", { date: body?.date });
    }

    // block past (by instant)
    const inputInstant = new Date(dateStr);
    if (Number.isNaN(inputInstant.getTime())) {
      return jsonError(400, "DATE_INVALID", "Ungültiges Datum.", { date: body?.date });
    }
    if (inputInstant.getTime() < Date.now()) {
      return jsonError(400, "DATE_PAST", "Buchung in der Vergangenheit ist nicht möglich.");
    }

    // 2) Validate customer
    const custRaw = body?.customer;
    if (!isRecord(custRaw)) {
      return jsonError(400, "CUSTOMER_REQUIRED", "customer ist erforderlich.");
    }

    const customer: Customer = {
      name: normalizeName(custRaw.name),
      email: normalizeEmail(custRaw.email),
      phone: normalizePhone(custRaw.phone),
    };

    if (customer.name.length < 2) {
      return jsonError(400, "CUSTOMER_NAME_REQUIRED", "customer.name ist erforderlich.");
    }
    if (!customer.email.includes("@")) {
      return jsonError(400, "CUSTOMER_EMAIL_REQUIRED", "customer.email ist erforderlich.");
    }

    // 3) Validate items
    const itemsRaw = body?.items;
    if (!Array.isArray(itemsRaw) || itemsRaw.length === 0) {
      return jsonError(400, "ITEMS_REQUIRED", "items[] ist erforderlich.");
    }

    const catalog = buildCatalog();

    // normalize items
    const normalized: NormalizedItem[] = itemsRaw.map((it: IncomingItem, idx: number) => {
      const categoryKey = asString(it?.categoryKey).trim();
      const duration = it?.duration;
      const quantity = toInt(it?.quantity);

      if (!categoryKey) {
        throw { status: 400, code: "ITEM_CATEGORY_MISSING", message: `Item ${idx}: categoryKey fehlt.` };
      }
      if (!isDurationKey(duration)) {
        throw { status: 400, code: "ITEM_DURATION_INVALID", message: `Item ${idx}: duration ungültig.` };
      }
      if (!Number.isFinite(quantity) || quantity < 1) {
        throw { status: 400, code: "ITEM_QUANTITY_INVALID", message: `Item ${idx}: quantity ungültig.` };
      }

      const row = catalog.get(categoryKey);
      if (!row) {
        throw { status: 400, code: "ITEM_CATEGORY_UNKNOWN", message: `Item ${idx}: unknown categoryKey.` };
      }

      const unit = getUnitPriceCHF(row, duration);
      if (!unit) {
        throw { status: 400, code: "ITEM_DURATION_NOT_AVAILABLE", message: `Item ${idx}: duration nicht verfügbar.` };
      }

      const stock = getStockForCategory(categoryKey);
      if (stock <= 0) {
        throw { status: 409, code: "OUT_OF_STOCK", message: `Kategorie nicht verfügbar.`, details: { categoryKey } };
      }

      const totalCHF = unit * quantity;

      return {
        categoryKey,
        duration,
        quantity,
        unitPriceCHF: unit,
        totalCHF,
        stock,
        labelDE: row?.category?.de,
        labelEN: row?.category?.en,
      };
    });

    // Optional: Merge same categoryKey+duration into one line
    // (führt zu weniger DB-rows, weniger Risiko für Inventory double-check)
    const merged = mergeItems(normalized);

    // 4) Inventory check (single DB query)
    const { start, end } = bounds;

    /**
     * Wir summieren pro tourId (=categoryKey) die bereits reservierten "people" (=quantity),
     * im Zurich Tagesfenster.
     *
     * Hinweis:
     * In deinem Schema wird Rentals aktuell über booking.tourId + bookingType=RENTAL modelliert.
     */
    const existing = await prisma.booking.groupBy({
      by: ["tourId"],
      where: {
        bookingType: "RENTAL",
        bookingStatus: { not: "CANCELLED" },
        date: { gte: start, lt: end },
      },
      _sum: { people: true },
    });

    const reservedByCategory = new Map<string, number>();
    for (const g of existing) {
      const key = String(g.tourId);
      reservedByCategory.set(key, g._sum.people ?? 0);
    }

    // Validate each merged line against stock
    for (const it of merged) {
      const reserved = reservedByCategory.get(it.categoryKey) ?? 0;
      const remaining = it.stock - reserved;

      if (it.quantity > remaining) {
        return jsonError(
          409,
          "INSUFFICIENT_INVENTORY",
          "Nicht genügend Inventar verfügbar.",
          {
            categoryKey: it.categoryKey,
            requested: it.quantity,
            reserved,
            stock: it.stock,
            remaining,
            dateLocal: bounds.dateLocal,
          }
        );
      }
    }

    // 5) Create bookings (transaction)
    const bookingIds = await prisma.$transaction(async (tx: any) => {
      const ids: string[] = [];

      for (const it of merged) {
        const booking = await tx.booking.create({
          data: {
            bookingType: "RENTAL",
            tourId: it.categoryKey, // reused field
            tier: it.duration, // reused field
            people: it.quantity, // reused field
            date: inputInstant, // keep original instant, but inventory check was day-based
            pricePerPersonCHF: it.unitPriceCHF,
            totalAmountCHF: it.totalCHF,
            depositAmountCHF: 0,
            restOnSiteCHF: it.totalCHF,
            customerName: customer.name,
            customerEmail: customer.email,
            customerPhone: customer.phone,
          },
          select: { id: true },
        });

        ids.push(booking.id);
      }

      return ids;
    });

    // 6) Response
    const totalCHF = merged.reduce((sum, it) => sum + it.totalCHF, 0);

    return jsonOk({
      ok: true,
      bookingIds,
      summary: {
        dateLocal: bounds.dateLocal,
        itemCount: merged.length,
        totalCHF,
      },
    });
  } catch (err: any) {
    // Handle our structured throws
    if (err && typeof err === "object" && "status" in err && "code" in err && "message" in err) {
      return jsonError(err.status, err.code, err.message, err.details);
    }

    return jsonError(
      500,
      "SERVER_ERROR",
      err instanceof Error ? err.message : "Unexpected error"
    );
  }
}

// -----------------------------
// Utilities: Merge items
// -----------------------------

function mergeItems(items: NormalizedItem[]) {
  const m = new Map<string, NormalizedItem>();

  for (const it of items) {
    const k = `${it.categoryKey}__${it.duration}`;

    const existing = m.get(k);
    if (!existing) {
      m.set(k, { ...it });
      continue;
    }

    const qty = existing.quantity + it.quantity;
    existing.quantity = qty;
    existing.totalCHF = existing.unitPriceCHF * qty;
  }

  return Array.from(m.values());
}