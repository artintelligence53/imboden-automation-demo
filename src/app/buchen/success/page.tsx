"use client";

import React, { useEffect, useState } from "react";
import { formatCHF } from "@/lib/pricing";

type Booking = {
  id: string;
  bookingStatus: string;
  paymentStatus: string;
  stripeSessionId: string | null;
  createdAt: string;
  updatedAt: string;
  totalAmountCHF: number;
  depositAmountCHF: number;
  restOnSiteCHF: number;
};

export default function SuccessPage() {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const bookingId = sp.get("bookingId");
    if (!bookingId) {
      setError("bookingId fehlt.");
      return;
    }

    (async () => {
      try {
        const res = await fetch(`/api/bookings/get?id=${encodeURIComponent(bookingId)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || "Konnte Buchung nicht laden");
        setBooking(json.booking);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-3xl px-6 py-14">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Zahlung erfolgreich ✅</h1>
        <p className="mt-2 text-white/70">Deine Anzahlung wurde verarbeitet. Hier ist deine Buchungsübersicht.</p>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
            {error}
          </div>
        )}

        {booking && (
          <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm text-white/60">Booking ID</div>
                <div className="font-mono text-white/90">{booking.id}</div>
              </div>
              <div className="text-sm">
                <div className="text-white/60">Status</div>
                <div className="text-white/90">
                  {booking.bookingStatus} • {booking.paymentStatus}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-white/70">Total</span>
                <span className="text-white/90">CHF {formatCHF(booking.totalAmountCHF)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Anzahlung</span>
                <span className="text-white/90">CHF {formatCHF(booking.depositAmountCHF)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Rest vor Ort</span>
                <span className="text-white/90">CHF {formatCHF(booking.restOnSiteCHF)}</span>
              </div>
            </div>

            <div className="mt-5 text-sm text-white/70">
              Bitte erscheine pünktlich. Der Restbetrag wird vor Ort bezahlt. Bei Fragen kannst du uns jederzeit kontaktieren.
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="/"
                className="rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-sm hover:bg-white/15"
              >
                Zur Startseite
              </a>
              <a
                href="/buchen"
                className="rounded-xl border border-white/10 bg-white px-4 py-2 text-sm text-black hover:bg-white/90"
              >
                Neue Buchung
              </a>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}