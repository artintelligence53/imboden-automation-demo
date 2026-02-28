// src/lib/availability-engine.ts
import { prisma } from "@/lib/prisma";
import { BOOKING_RULES, type PackageTier, type TourId } from "@/lib/products";
import {
  CLOSE_HOUR,
  getSlotCapacity,
  MAX_PEOPLE,
  OPEN_HOUR,
  REGULAR_TOUR_DAYS,
  SEASON_END,
  SEASON_START,
  TOUR_DURATION_MINUTES,
  TOUR_SLOTS,
  type TourSlot,
} from "@/lib/booking-config";
import { getZurichParts, toISODateZurich, toTimeHHMMZurich, weekdayNumberZurich } from "@/lib/time-zurich";

export type AvailabilityInput = {
  tourId: TourId;
  tier: PackageTier;
  people: number;
  dateISO: string; // ISO instant of the selected start time (client sends this)
};

export type AvailabilityOk = {
  available: true;
  canRequest: false;
  startAtISO: string;
  endAtISO: string;
  dateZurich: string; // YYYY-MM-DD
  timeZurich: string; // HH:MM
  reserved: number;
  capacity: number;
};

export type AvailabilityNo = {
  available: false;
  canRequest: boolean;
  reason:
    | "invalid_request"
    | "invalid_people"
    | "invalid_date"
    | "past_date"
    | "outside_season"
    | "outside_opening_hours"
    | "invalid_time_slot"
    | "min_people_not_reached"
    | "max_people_exceeded"
    | "outside_regular_days"
    | "slot_full"
    | "server_error";
  allowedDays?: string[];
  allowedTimes?: readonly TourSlot[];
  minPeople?: number;
  maxPeople?: number;
  reserved?: number;
  capacity?: number;
  dateZurich?: string;
  timeZurich?: string;
};

export type AvailabilityResult = AvailabilityOk | AvailabilityNo;

function isValidSlotTime(time: string): time is TourSlot {
  return (TOUR_SLOTS as readonly string[]).includes(time);
}

function inSeasonZurich(d: Date) {
  const p = getZurichParts(d);
  const startOk =
    p.month > SEASON_START.month || (p.month === SEASON_START.month && p.day >= SEASON_START.day);
  const endOk =
    p.month < SEASON_END.month || (p.month === SEASON_END.month && p.day <= SEASON_END.day);
  return startOk && endOk;
}

function withinOpeningHoursZurich(d: Date) {
  const p = getZurichParts(d);
  const minutes = p.hour * 60 + p.minute;
  return minutes >= OPEN_HOUR * 60 && minutes <= CLOSE_HOUR * 60;
}

function clampInt(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

export async function checkAvailability(input: AvailabilityInput): Promise<AvailabilityResult> {
  try {
    const { tourId, tier } = input ?? ({} as AvailabilityInput);
    const peopleRaw = Number(input?.people);
    const dateISO = String(input?.dateISO ?? "");

    if (!tourId || !tier || !dateISO || !Number.isFinite(peopleRaw)) {
      return { available: false, canRequest: false, reason: "invalid_request" };
    }

    const minPeople = BOOKING_RULES?.minPeople ?? 2;

    const people = clampInt(peopleRaw, 1, 9999);
    if (people < 1) return { available: false, canRequest: false, reason: "invalid_people" };

    if (people < minPeople) {
      return {
        available: false,
        canRequest: false,
        reason: "min_people_not_reached",
        minPeople,
      };
    }

    if (people > MAX_PEOPLE) {
      return {
        available: false,
        canRequest: true,
        reason: "max_people_exceeded",
        maxPeople: MAX_PEOPLE,
      };
    }

    const startAt = new Date(dateISO);
    if (Number.isNaN(startAt.getTime())) {
      return { available: false, canRequest: false, reason: "invalid_date" };
    }

    if (startAt.getTime() < Date.now()) {
      return { available: false, canRequest: false, reason: "past_date" };
    }

    // Zurich-local season
    if (!inSeasonZurich(startAt)) {
      return { available: false, canRequest: true, reason: "outside_season" };
    }

    // Zurich-local opening hours
    if (!withinOpeningHoursZurich(startAt)) {
      return { available: false, canRequest: true, reason: "outside_opening_hours" };
    }

    // Slot validation based on Zurich-local wall time
    const timeHHMM = toTimeHHMMZurich(startAt);
    if (!isValidSlotTime(timeHHMM)) {
      return {
        available: false,
        canRequest: true,
        reason: "invalid_time_slot",
        allowedTimes: TOUR_SLOTS,
      };
    }

    // Regular operating days: Wed/Sat/Sun (Zurich)
    const wd = weekdayNumberZurich(startAt);
    if (!REGULAR_TOUR_DAYS.has(wd)) {
      return {
        available: false,
        canRequest: true,
        reason: "outside_regular_days",
        allowedDays: ["Mittwoch", "Samstag", "Sonntag"],
      };
    }

    // Capacity per slot window (overlap check)
    const durationMin = TOUR_DURATION_MINUTES[tourId] ?? 180;
    const endAt = new Date(startAt.getTime() + durationMin * 60_000);

    const capacity = getSlotCapacity(tourId, tier);

    // Enterprise overlap query:
    // existing.startAt < endAt AND existing.endAt > startAt
    // We rely on endAt being stored for TOUR bookings.
    const agg = await prisma.booking.aggregate({
      where: {
        bookingType: "TOUR",
        bookingMode: "STANDARD",
        bookingStatus: { not: "CANCELLED" },
        tourId,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      _sum: { people: true },
    });

    const reserved = agg._sum.people ?? 0;

    if (reserved + people > capacity) {
      return {
        available: false,
        canRequest: true,
        reason: "slot_full",
        reserved,
        capacity,
        dateZurich: toISODateZurich(startAt),
        timeZurich: timeHHMM,
      };
    }

    return {
      available: true,
      canRequest: false,
      startAtISO: startAt.toISOString(),
      endAtISO: endAt.toISOString(),
      dateZurich: toISODateZurich(startAt),
      timeZurich: timeHHMM,
      reserved,
      capacity,
    };
  } catch {
    return { available: false, canRequest: true, reason: "server_error" };
  }
}