// src/lib/time-zurich.ts
// Timezone-safe helpers for Europe/Zurich (DST safe)

export type ZurichParts = {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  weekdayShort: string; // e.g. "Mo", "Di" (locale dependent)
};

const TZ = "Europe/Zurich";

const fmt = new Intl.DateTimeFormat("de-CH", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  weekday: "short",
  hour12: false,
});

function partsToRecord(d: Date) {
  const parts = fmt.formatToParts(d);
  const rec: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") rec[p.type] = p.value;
  }
  return rec;
}

export function getZurichParts(d: Date): ZurichParts {
  const r = partsToRecord(d);
  // de-CH typically returns weekday like "Mo.", "Di." -> normalize
  const weekdayShort = (r.weekday || "").replace(".", "").trim();

  return {
    year: Number(r.year),
    month: Number(r.month),
    day: Number(r.day),
    hour: Number(r.hour),
    minute: Number(r.minute),
    weekdayShort,
  };
}

/**
 * Returns ISO date string YYYY-MM-DD in Zurich local day (NOT UTC day).
 */
export function toISODateZurich(d: Date) {
  const p = getZurichParts(d);
  const mm = String(p.month).padStart(2, "0");
  const dd = String(p.day).padStart(2, "0");
  return `${p.year}-${mm}-${dd}`;
}

/**
 * Weekday number compatible with JS getDay(): 0=Sun ... 6=Sat, but in Zurich.
 */
export function weekdayNumberZurich(d: Date) {
  // We derive from localized weekdayShort to avoid timezone pitfalls.
  const w = getZurichParts(d).weekdayShort.toLowerCase();
  // de-CH: Mo Di Mi Do Fr Sa So
  if (w.startsWith("so")) return 0;
  if (w.startsWith("mo")) return 1;
  if (w.startsWith("di")) return 2;
  if (w.startsWith("mi")) return 3;
  if (w.startsWith("do")) return 4;
  if (w.startsWith("fr")) return 5;
  if (w.startsWith("sa")) return 6;
  // fallback: try Date.getDay() (rare)
  return d.getDay();
}

/**
 * Convert a Zurich local date+time into a real Date (UTC instant).
 * Input: date "YYYY-MM-DD", time "HH:MM" interpreted in Europe/Zurich.
 *
 * This uses the "Intl offset trick": create a UTC date from parts and then
 * re-interpret in Zurich via formatting to get correct wall time.
 */
export function zurichLocalToDate(dateYYYYMMDD: string, timeHHMM: string): Date {
  const [y, m, d] = dateYYYYMMDD.split("-").map(Number);
  const [hh, mm] = timeHHMM.split(":").map(Number);

  // Create a UTC date with same numeric components (not yet Zurich-correct)
  const approxUTC = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));

  // We now compute what Zurich wall-time those components correspond to and adjust
  const p = getZurichParts(approxUTC);

  // If Zurich wall time doesn't match desired (DST offset), shift by difference.
  const desiredMinutes = hh * 60 + mm;
  const gotMinutes = p.hour * 60 + p.minute;

  const diff = gotMinutes - desiredMinutes;
  // diff could be +/- 60 around DST changes
  return new Date(approxUTC.getTime() - diff * 60_000);
}

/**
 * Format HH:MM in Zurich for a given instant.
 */
export function toTimeHHMMZurich(d: Date) {
  const p = getZurichParts(d);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}