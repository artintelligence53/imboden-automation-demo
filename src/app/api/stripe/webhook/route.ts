import Stripe from "stripe";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { PaymentStatus, BookingStatus } from "@prisma/client";

export const runtime = "nodejs";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2026-02-25.clover",
});

function jsonOk(extra?: Record<string, unknown>) {
  return NextResponse.json({ received: true, ...extra });
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Missing STRIPE_WEBHOOK_SECRET" }, { status: 500 });

  const h = await headers();
  const sig = h.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });

  let event: Stripe.Event;

  try {
    const rawBody = await req.text();
    event = stripe.webhooks.constructEvent(rawBody, sig, secret);
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid signature", details: err instanceof Error ? err.message : String(err) },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      /**
       * ✅ SUCCESS: Checkout completed
       * Canonical signal for "deposit paid".
       */
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.bookingId;

        if (!bookingId) return jsonOk({ ignored: "missing_bookingId" });

        // Idempotent-ish: only send email if this is the first time we confirm
        const existing = await prisma.booking.findUnique({
          where: { id: bookingId },
          select: {
            id: true,
            customerName: true,
            customerEmail: true,
            totalAmountCHF: true,
            paymentStatus: true,
            bookingStatus: true,
          },
        });

        if (!existing) return jsonOk({ ignored: "booking_not_found" });

        const alreadyConfirmed =
  existing.paymentStatus === PaymentStatus.PAID &&
  existing.bookingStatus === BookingStatus.CONFIRMED;

        const booking = await prisma.booking.update({
          where: { id: bookingId },
          data: {
  paymentStatus: PaymentStatus.PAID,
  bookingStatus: BookingStatus.CONFIRMED,
            stripeSessionId: session.id,
          },
          select: {
            id: true,
            customerName: true,
            customerEmail: true,
            totalAmountCHF: true,
            paymentStatus: true,
            bookingStatus: true,
          },
        });

        // Send confirmation email only once
        if (!alreadyConfirmed) {
          try {
            await sendBookingConfirmationEmail({
              name: booking.customerName,
              email: booking.customerEmail,
              bookingId: booking.id,
              totalCHF: booking.totalAmountCHF,
            });
          } catch (e) {
            // Don't fail webhook if email fails
            return jsonOk({ handled: "checkout.session.completed", bookingId, email: "failed" });
          }
        }

        return jsonOk({ handled: "checkout.session.completed", bookingId, email: alreadyConfirmed ? "skipped" : "sent" });
      }

      /**
       * ❌ Checkout expired
       */
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.bookingId;
        if (!bookingId) return jsonOk({ ignored: "missing_bookingId" });

        await prisma.booking.update({
  where: { id: bookingId },
  data: {
    paymentStatus: PaymentStatus.UNPAID,
    bookingStatus: BookingStatus.CANCELLED,
    stripeSessionId: session.id,
  },
});

        return jsonOk({ handled: "checkout.session.expired", bookingId });
      }

      /**
       * ❌ Payment intent failed
       */
      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const bookingId = (pi.metadata?.bookingId as string | undefined) ?? undefined;
        if (!bookingId) return jsonOk({ ignored: "missing_bookingId" });

        await prisma.booking.update({
  where: { id: bookingId },
  data: { paymentStatus: PaymentStatus.UNPAID },
});

        return jsonOk({ handled: "payment_intent.payment_failed", bookingId });
      }

      default:
        // Acknowledge all other events so Stripe doesn't retry.
        return jsonOk({ unhandled: event.type });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);

    // Prisma "record not found" safeguard: acknowledge to avoid Stripe retry loops.
    if (msg.toLowerCase().includes("record to update not found")) {
      return jsonOk({ ignored: "booking_not_found" });
    }

    return NextResponse.json({ error: "Webhook handler error", details: msg }, { status: 500 });
  }
}