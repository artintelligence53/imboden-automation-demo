import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tourTotals } from "@/lib/pricing";
import { BOOKING_RULES, TOURS, PackageTier, TourId } from "@/lib/products";

export const runtime = "nodejs";

const MAX_TOUR_PEOPLE = 13;
const FUTURE_BUFFER_MINUTES = 5;

function isValidTier(x: unknown): x is PackageTier {
  return x === "basic" || x === "premium";
}

function isValidTourId(x: unknown): x is TourId {
  return x === "waterfall" || x === "viewpoint";
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const tourId = body?.tourId;
    const tier = body?.tier;
    const people = Number(body?.people);
    const dateStr = body?.date;
    const customer = body?.customer ?? {};
    const acceptedTerms = Boolean(body?.acceptedTerms);

    // Validate core fields
    if (!isValidTourId(tourId)) {
      return NextResponse.json({ error: "Invalid tourId" }, { status: 400 });
    }

    if (!isValidTier(tier)) {
      return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
    }

    if (!Number.isFinite(people)) {
      return NextResponse.json({ error: "Invalid people value" }, { status: 400 });
    }

    if (people < BOOKING_RULES.minPeople || people > MAX_TOUR_PEOPLE) {
      return NextResponse.json(
        { error: `people must be between ${BOOKING_RULES.minPeople} and ${MAX_TOUR_PEOPLE}` },
        { status: 400 }
      );
    }

    if (!dateStr || typeof dateStr !== "string") {
      return NextResponse.json({ error: "date is required (ISO string)" }, { status: 400 });
    }

    const date = new Date(dateStr);

    if (Number.isNaN(date.getTime())) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    }

    // ❌ No past bookings (+ small buffer)
    const minAllowed = Date.now() + FUTURE_BUFFER_MINUTES * 60 * 1000;
    if (date.getTime() < minAllowed) {
      return NextResponse.json(
        { error: `date must be at least ${FUTURE_BUFFER_MINUTES} minutes in the future` },
        { status: 400 }
      );
    }

    // Determine weekday
    const weekday = date.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();

    // Find tour
    const tour = TOURS.find((t) => t.id === tourId);
    if (!tour) {
      return NextResponse.json({ error: "Tour not found" }, { status: 400 });
    }

    // Resolve booking rules
    const allowedDays = tour.bookingRules?.allowedWeekdays ?? BOOKING_RULES.allowedDays;
    const minPeopleRequired = tour.bookingRules?.minPeople ?? BOOKING_RULES.minPeople;

    // Validate minimum people (per tour rules)
    if (people < minPeopleRequired) {
      return NextResponse.json({ error: `Minimum people: ${minPeopleRequired}` }, { status: 400 });
    }

    // Validate weekday (only allowed days)
    if (!allowedDays.includes(weekday as any)) {
      return NextResponse.json({ error: "Day not allowed", allowedDays }, { status: 400 });
    }

    // Validate customer
    const name = String(customer?.name ?? "").trim();
    const email = String(customer?.email ?? "").trim();
    const phone = customer?.phone ? String(customer.phone).trim() : null;

    if (name.length < 2) {
      return NextResponse.json({ error: "customer.name required" }, { status: 400 });
    }

    if (!email.includes("@")) {
      return NextResponse.json({ error: "customer.email required" }, { status: 400 });
    }
    if (!acceptedTerms) {
  return NextResponse.json(
    { error: "Terms must be accepted" },
    { status: 400 }
  );
}
    // Calculate totals
    const totals = tourTotals(tourId, tier, people);

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        tourId,
        tier,
        people: totals.people,
        date,

        pricePerPersonCHF: Math.round(totals.per),
        totalAmountCHF: Math.round(totals.total),
        depositAmountCHF: Math.round(totals.deposit),
        restOnSiteCHF: Math.round(totals.restOnSite),

        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        acceptedTerms: true,
        acceptedTermsAt: new Date(),
      },
      select: {
        id: true,
        bookingStatus: true,
        paymentStatus: true,
        totalAmountCHF: true,
        depositAmountCHF: true,
        restOnSiteCHF: true,
      },
    });

    return NextResponse.json({ ok: true, booking });
  } catch (err) {
    return NextResponse.json(
      { error: "Unexpected error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}