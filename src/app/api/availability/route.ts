import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BOOKING_RULES } from "@/lib/products";
import {
  REGULAR_TOUR_DAYS,
  OPEN_HOUR,
  CLOSE_HOUR,
  SEASON_START,
  SEASON_END,
  TOUR_DURATION_MINUTES,
  TOUR_SLOTS,
  getSlotCapacity,
} from "@/lib/booking-config";
import {
  getZurichParts,
  weekdayNumberZurich,
  toISODateZurich,
  toTimeHHMMZurich,
} from "@/lib/time-zurich";

export const runtime = "nodejs";

type AvailabilityOk = {
  available: true;
  reserved: number;
  capacity: number;
  date: string; // YYYY-MM-DD Zurich
  time: string; // HH:MM Zurich
};

type AvailabilityNo = {
  available: false;
  canRequest?: boolean;
  reason:
    | "invalid_request"
    | "invalid_people"
    | "invalid_date"
    | "past_date"
    | "outside_season"
    | "outside_opening_hours"
    | "invalid_time_slot"
    | "min_people_not_reached"
    | "outside_regular_days"
    | "slot_full"
    | "server_error";
  allowedDays?: string[];
  allowedTimes?: readonly string[];
  minPeople?: number;
  reserved?: number;
  capacity?: number;
  date?: string;
  time?: string;
};

const MAX_PEOPLE = 13;

function inSeasonZurich(d: Date) {
  const { month, day } = getZurichParts(d); // month 1-12
  const startOk =
    month > SEASON_START.month ||
    (month === SEASON_START.month && day >= SEASON_START.day);
  const endOk =
    month < SEASON_END.month ||
    (month === SEASON_END.month && day <= SEASON_END.day);
  return startOk && endOk;
}

function withinOpeningHoursZurich(d: Date) {
  const { hour, minute } = getZurichParts(d);
  const mins = hour * 60 + minute;
  return mins >= OPEN_HOUR * 60 && mins <= CLOSE_HOUR * 60;
}

function isValidSlotTime(timeHHMM: string) {
  return (TOUR_SLOTS as readonly string[]).includes(timeHHMM);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // ✅ Accept BOTH payload styles:
    // - old: { date: ISOString, people }
    // - new enterprise: { dateISO: ISOString, people, tourId, tier }
    const dateISO = (body?.dateISO ?? body?.date) as string | undefined;
    const tourId = body?.tourId as string | undefined;
    const tier = body?.tier as string | undefined;
    const peopleRaw = body?.people;

    if (!dateISO || typeof dateISO !== "string") {
      const res: AvailabilityNo = { available: false, reason: "invalid_request" };
      return NextResponse.json(res, { status: 400 });
    }

    const nPeople = Number(peopleRaw);
    if (!Number.isFinite(nPeople) || nPeople < 1 || nPeople > MAX_PEOPLE) {
      const res: AvailabilityNo = { available: false, reason: "invalid_people" };
      return NextResponse.json(res, { status: 400 });
    }

    const startAt = new Date(dateISO);
    if (Number.isNaN(startAt.getTime())) {
      const res: AvailabilityNo = { available: false, reason: "invalid_date" };
      return NextResponse.json(res, { status: 400 });
    }

    if (startAt.getTime() < Date.now()) {
      const res: AvailabilityNo = { available: false, reason: "past_date" };
      return NextResponse.json(res, { status: 400 });
    }

    // ✅ Min people from your rules
    if (nPeople < BOOKING_RULES.minPeople) {
      const res: AvailabilityNo = {
        available: false,
        reason: "min_people_not_reached",
        minPeople: BOOKING_RULES.minPeople,
      };
      return NextResponse.json(res);
    }

    // ✅ Season guardrail (Zurich)
    if (!inSeasonZurich(startAt)) {
      const res: AvailabilityNo = {
        available: false,
        canRequest: true,
        reason: "outside_season",
      };
      return NextResponse.json(res);
    }

    // ✅ Opening hours guardrail (Zurich)
    if (!withinOpeningHoursZurich(startAt)) {
      const res: AvailabilityNo = {
        available: false,
        canRequest: true,
        reason: "outside_opening_hours",
      };
      return NextResponse.json(res);
    }

    // ✅ Slot validation (09:00 / 14:00 Zurich)
    const timeHHMM = toTimeHHMMZurich(startAt);
    if (!isValidSlotTime(timeHHMM)) {
      const res: AvailabilityNo = {
        available: false,
        canRequest: true,
        reason: "invalid_time_slot",
        allowedTimes: TOUR_SLOTS,
      };
      return NextResponse.json(res);
    }

    // ✅ Regular days (Mi/Sa/So) in Zurich (NOT UTC)
    const wd = weekdayNumberZurich(startAt); // 0..6
    const regularDay = REGULAR_TOUR_DAYS.has(wd);
    if (!regularDay) {
      const res: AvailabilityNo = {
        available: false,
        canRequest: true,
        reason: "outside_regular_days",
        allowedDays: ["Mittwoch", "Samstag", "Sonntag"],
      };
      return NextResponse.json(res);
    }

    // ✅ If your wizard sends tourId/tier we can do DB capacity
    // If not, we still allow booking (fallback capacity = MAX_PEOPLE)
    const safeTourId = (tourId === "waterfall" || tourId === "viewpoint") ? tourId : undefined;
    const safeTier = (tier === "basic" || tier === "premium") ? tier : undefined;

    const durationMin = safeTourId ? (TOUR_DURATION_MINUTES[safeTourId] ?? 180) : 180;
    const endAt = new Date(startAt.getTime() + durationMin * 60_000);

    const capacity =
      safeTourId && safeTier ? getSlotCapacity(safeTourId, safeTier) : MAX_PEOPLE;

    // DB sum of people for same startAt slot
    const agg = await prisma.booking.aggregate({
      where: {
        bookingType: "TOUR",
        bookingMode: "STANDARD",
        bookingStatus: { not: "CANCELLED" },
        // if tourId is known, filter it; else count all tours in slot
        ...(safeTourId ? { tourId: safeTourId } : {}),
        startAt: { gte: startAt, lt: endAt },
      },
      _sum: { people: true },
    });

    const reserved = agg._sum.people ?? 0;

    if (reserved + nPeople > capacity) {
      const res: AvailabilityNo = {
        available: false,
        canRequest: true,
        reason: "slot_full",
        reserved,
        capacity,
        date: toISODateZurich(startAt),
        time: timeHHMM,
      };
      return NextResponse.json(res);
    }

    const ok: AvailabilityOk = {
      available: true,
      reserved,
      capacity,
      date: toISODateZurich(startAt),
      time: timeHHMM,
    };

    return NextResponse.json(ok);
  } catch {
    const res: AvailabilityNo = { available: false, reason: "server_error" };
    return NextResponse.json(res, { status: 500 });
  }
}