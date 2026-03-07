import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

let stripeClient: Stripe | null = null;

function getStripe() {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;

    if (!key) {
      throw new Error("Missing STRIPE_SECRET_KEY");
    }

    stripeClient = new Stripe(key, {
      apiVersion: "2026-02-25.clover",
    });
  }

  return stripeClient;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const bookingId = body?.bookingId as string;

    if (!bookingId) {
      return NextResponse.json({ error: "bookingId required" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const amountCents = booking.depositAmountCHF * 100;

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      currency: "chf",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "chf",
            unit_amount: amountCents,
            product_data: {
              name: `Imboden Bike – Deposit (${booking.tourId}, ${booking.tier})`,
              description: `Booking ${bookingId} • ${booking.people} people`,
            },
          },
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"}/buchen/success?bookingId=${bookingId}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"}/buchen?cancelled=1`,
      metadata: {
        bookingId,
      },
    });

    await prisma.booking.update({
      where: { id: bookingId },
      data: { stripeSessionId: session.id },
    });

    return NextResponse.json({
      ok: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Stripe checkout error",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}