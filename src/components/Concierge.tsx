"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

type Message = {
  role: "user" | "assistant"
  text: string
}

/* ======================================================
   DEMO CONTACT (Max)
====================================================== */

const DEMO_CONTACT = {
  phoneDisplay: "+49 171 4178255",
  phoneE164: "+491714178255",
  email: "max@artintelligence.ch",
  whatsappLink: "https://wa.me/491714178255",

  // Maps bleibt Imboden (Demo: Location real)
  mapsLink:
    "https://www.google.com/maps/place/Imboden+Bike/@46.5959825,7.9047209,17z/data=!3m1!4b1!4m6!3m5!1s0x478fa1b427d5bee5:0x768d01eb32c825e3!8m2!3d46.5959788!4d7.9073012!16s%2Fg%2F1thq8s22?entry=ttu&g_ep=EgoyMDI2MDIxMS4wIKXMDSoASAFQAw%3D%3D",
}

export default function Concierge() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Willkommen in Lauterbrunnen. Möchtest du eine Tour oder lieber frei fahren?",
    },
  ])

  const router = useRouter()

  function addAssistant(text: string) {
    setMessages((prev) => [...prev, { role: "assistant", text }])
  }

  function go(path: string) {
    setTimeout(() => router.push(path), 650)
  }

  function openExternal(url: string) {
    window.open(url, "_blank", "noopener,noreferrer")
  }

  function handleIntent(text: string) {
    const t = text.toLowerCase()

    // Maps / location
    if (
      t.includes("map") ||
      t.includes("maps") ||
      t.includes("route") ||
      t.includes("location") ||
      t.includes("standort") ||
      t.includes("wo seid") ||
      t.includes("google")
    ) {
      addAssistant("Natürlich. Ich öffne dir die Route zu Imboden Bike.")
      setTimeout(() => openExternal(DEMO_CONTACT.mapsLink), 700)
      return
    }

    // Payment
    if (
      t.includes("payment") ||
      t.includes("pay") ||
      t.includes("bezahlen") ||
      t.includes("stripe") ||
      t.includes("apple pay") ||
      t.includes("google pay") ||
      t.includes("visa") ||
      t.includes("mastercard") ||
      t.includes("klarna")
    ) {
      addAssistant(
        "Du kannst sicher via Stripe bezahlen: Visa, Mastercard, Apple Pay, Google Pay (und Klarna). Touren: 50% online, Rest vor Ort."
      )
      addAssistant("Wenn du möchtest, bringe ich dich direkt zur Buchung.")
      return
    }

    // Opening hours
    if (
      t.includes("opening") ||
      t.includes("hours") ||
      t.includes("open") ||
      t.includes("öffnungs") ||
      t.includes("wann") ||
      t.includes("heute offen")
    ) {
      addAssistant(
        "Öffnungszeiten: Mo–Fr 09:00–12:00 & 13:00–17:00 · Sa/So 09:00–17:00."
      )
      addAssistant("Möchtest du jetzt eine Tour buchen oder ein Bike reservieren?")
      return
    }

    // Tours
    if (
      t.includes("tour") ||
      t.includes("guided") ||
      t.includes("waterfall") ||
      t.includes("viewpoint") ||
      t.includes("panorama") ||
      t.includes("guide") ||
      t.includes("wasserfall") ||
      t.includes("aussicht")
    ) {
      addAssistant("Perfekt. Ich empfehle dir unsere geführten Touren.")
      go("/touren")
      return
    }

    // Rental
    if (
      t.includes("rent") ||
      t.includes("rental") ||
      t.includes("mieten") ||
      t.includes("verleih") ||
      t.includes("bike") ||
      t.includes("e-bike") ||
      t.includes("ebike")
    ) {
      addAssistant(
        "Alles klar. Für maximale Freiheit empfehle ich dir ein Premium Rental."
      )
      go("/verleih")
      return
    }

    // Booking
    if (
      t.includes("book") ||
      t.includes("booking") ||
      t.includes("reserve") ||
      t.includes("buchen") ||
      t.includes("reservieren")
    ) {
      addAssistant("Perfekt. Ich bringe dich direkt zur Buchung.")
      go("/buchen")
      return
    }

    // WhatsApp / Call / Email
    if (t.includes("whatsapp")) {
      addAssistant("Natürlich. Ich öffne WhatsApp Support.")
      setTimeout(() => openExternal(DEMO_CONTACT.whatsappLink), 700)
      return
    }

    if (t.includes("mail") || t.includes("email") || t.includes("e-mail")) {
      addAssistant(`Gerne. Du kannst uns hier schreiben: ${DEMO_CONTACT.email}`)
      setTimeout(() => {
        window.location.href = `mailto:${DEMO_CONTACT.email}`
      }, 700)
      return
    }

    if (t.includes("call") || t.includes("anrufen") || t.includes("phone")) {
      addAssistant(`Ruf uns direkt an: ${DEMO_CONTACT.phoneDisplay}`)
      setTimeout(() => {
        window.location.href = `tel:${DEMO_CONTACT.phoneE164}`
      }, 700)
      return
    }

    // Default smart response
    addAssistant(
      "Ich kann dir helfen mit: Touren, Verleih, Buchung, Route, Öffnungszeiten oder Zahlung. Was brauchst du?"
    )
  }

  function handleSend() {
    if (!input.trim()) return

    const userText = input.trim()

    setMessages((prev) => [...prev, { role: "user", text: userText }])
    setInput("")

    setTimeout(() => handleIntent(userText), 450)
  }

  return (
    <>
      {/* Floating Trigger */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-24 right-6 z-50 hidden md:flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black shadow-[0_20px_60px_rgba(0,0,0,0.12)] border border-black/10 hover:shadow-[0_25px_70px_rgba(0,0,0,0.16)] transition"
      >
        <span className="h-2 w-2 rounded-full bg-[rgb(212,175,55)]" />
        Private Guide
      </button>

      {/* Panel */}
      <div
        className={`fixed bottom-40 right-6 z-50 w-[390px] max-w-[calc(100vw-32px)] transition-all duration-400 ${
          open
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <div className="rounded-[28px] border border-black/10 bg-white shadow-[0_40px_120px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden">

          {/* Header */}
          <div className="px-6 py-5 border-b border-black/10 flex items-start justify-between gap-6">
            <div>
              <div className="text-sm font-semibold text-black">
                Dein privater Guide
              </div>
              <div className="text-xs text-black/50">
                Touren · Verleih · Buchung · Route · Zahlung
              </div>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-black/45 hover:text-black transition"
            >
              Schliessen
            </button>
          </div>

          {/* Quick actions */}
          <div className="px-6 pt-5 pb-3 grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                addAssistant("Ich öffne dir die Touren.")
                go("/touren")
              }}
              className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm font-semibold text-black hover:bg-black hover:text-white transition"
            >
              Touren →
            </button>

            <button
              onClick={() => {
                addAssistant("Ich öffne dir den Verleih.")
                go("/verleih")
              }}
              className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm font-semibold text-black hover:bg-black hover:text-white transition"
            >
              Verleih →
            </button>

            <button
              onClick={() => {
                addAssistant("Perfekt. Ich bringe dich zur Buchung.")
                go("/buchen")
              }}
              className="rounded-2xl border border-black/10 bg-[rgb(212,175,55)] px-4 py-3 text-sm font-semibold text-black hover:opacity-90 transition"
            >
              Jetzt buchen →
            </button>

            <button
              onClick={() => {
                addAssistant("Ich öffne dir die Route in Google Maps.")
                setTimeout(() => openExternal(DEMO_CONTACT.mapsLink), 650)
              }}
              className="rounded-2xl border border-black/10 bg-black/[0.02] px-4 py-3 text-sm font-semibold text-black hover:bg-black hover:text-white transition"
            >
              Route →
            </button>
          </div>

          {/* Messages */}
          <div className="px-6 py-5 space-y-4 max-h-[320px] overflow-y-auto text-sm">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-2xl px-4 py-3 leading-relaxed ${
                  m.role === "assistant"
                    ? "bg-black/[0.04] text-black/80"
                    : "bg-[rgb(212,175,55)] text-black ml-auto max-w-[80%]"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          {/* Input */}
          <div className="border-t border-black/10 px-4 py-4 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="z.B. Wo seid ihr? · Wie kann ich zahlen?"
              className="flex-1 rounded-full border border-black/10 px-4 py-2 text-sm text-black placeholder-black/40 focus:outline-none focus:border-black"
            />

            <button
              onClick={handleSend}
              className="rounded-full bg-black px-5 py-2 text-sm font-semibold text-white hover:opacity-90 transition"
            >
              →
            </button>
          </div>

          {/* Mini contact strip */}
          <div className="px-6 py-4 border-t border-black/10 text-xs text-black/50">
            Demo Kontakt:{" "}
            <a className="underline" href={`tel:${DEMO_CONTACT.phoneE164}`}>
              {DEMO_CONTACT.phoneDisplay}
            </a>{" "}
            ·{" "}
            <a className="underline" href={`mailto:${DEMO_CONTACT.email}`}>
              {DEMO_CONTACT.email}
            </a>
          </div>
        </div>
      </div>
    </>
  )
}