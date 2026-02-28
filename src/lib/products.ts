export type Lang = "de" | "en";
export type PackageTier = "basic" | "premium";
export type TourId = "waterfall" | "viewpoint";

export type Tour = {
  id: TourId;
  title: { de: string; en: string };
  duration: { de: string; en: string };
  difficulty: { de: string; en: string };
  distance: string;
  highlights: { de: string; en: string };
  bullets: { de: string[]; en: string[] };
  description: { de: string; en: string };
  optionalNote?: { de: string; en: string };
  includes: {
    basic: { de: string[]; en: string[] };
    premium: { de: string[]; en: string[] };
  };
  pricing: {
    currency: "CHF";
    depositPercent: 50;
    basic: { group_2_3: number; group_4_plus: number };
    premium: { group_2_3: number; group_4_plus: number };
  };

     bookingRules?: {
    allowedWeekdays: string[];
    minPeople: number;
  };
};


export type RentalRow = {
  category: { de: string; en: string };
  ageNote?: { de: string; en: string };
  prices: { h1?: number; h2?: number; h4?: number; day1?: number; after4pm?: number };
};

export const TOURS: Tour[] = [
  {
    id: "waterfall",
    title: { de: "Waterfall Adventure-Tour", en: "Waterfall Adventure Tour" },
    duration: { de: "3–4 Stunden", en: "3–4 hours" },
    difficulty: { de: "Easy", en: "Easy" },
    distance: "25 km",
    highlights: { de: "Natur pur, atemberaubende Wasserfälle", en: "Pure nature, breathtaking waterfalls" },
    bullets: {
      de: [
        "Radle an fantastischen Wasserfällen vorbei",
        "Spüre die Kraft der Natur aus nächster Nähe",
        "Leitung durch fachkundigen lokalen Guide",
        "Geeignet für jedes Fahrkönnen",
      ],
      en: [
        "Ride past iconic waterfalls",
        "Feel nature up close",
        "Led by an experienced local guide",
        "Suitable for all skill levels",
      ],
    },
    description: {
      de:
        "Diese abwechslungsreiche Bike-Tour durch das Lauterbrunnental führt vorbei an beeindruckenden Wasserfällen – u.a. Staubbachfall, Mürrenbachfall, Mattenbachfall und Schmadribachfälle. Im Hinteren Lauterbrunnental wird die Geschichte lebendig: Spuren von Bergbau, Kalkbrennerei und Köhlerei machen diese Tour zu einem faszinierenden Mix aus Natur und Geschichte.",
      en:
        "This varied ride through the Lauterbrunnen Valley takes you past spectacular waterfalls—incl. Staubbach, Mürrenbach, Mattenbach and Schmadribach. In the rear valley, history comes alive with traces of mining, lime kilns and charcoal burning—an exceptional mix of nature and heritage.",
    },
    optionalNote: { de: "Auf Wunsch auch mit den Trümmelbachfällen.", en: "Optional: include the Trümmelbach Falls on request." },
    includes: {
      basic: {
        de: ["E-Bike", "Guide", "Helm", "Snacks & Drinks während der Tour", "20% Rabatt auf Souvenir T-Shirt", "20% Rabatt auf Bike Trikot"],
        en: ["E-Bike", "Guide", "Helmet", "Snacks & drinks during the tour", "20% off souvenir T-shirt", "20% off bike jersey"],
      },
      premium: {
        de: ["E-Bike", "Guide", "Helm", "Snacks & Drinks während der Tour", "Kostenloses Souvenir T-Shirt", "Kostenloses Bike Trikot"],
        en: ["E-Bike", "Guide", "Helmet", "Snacks & drinks during the tour", "Free souvenir T-shirt", "Free bike jersey"],
      },
    },
    pricing: {
      currency: "CHF",
      depositPercent: 50,
      basic: { group_2_3: 350, group_4_plus: 250 },
      premium: { group_2_3: 450, group_4_plus: 350 },
    },
    bookingRules: {
  allowedWeekdays: ["WEDNESDAY", "SATURDAY", "SUNDAY"],
  minPeople: 2,
},
  },
  {
    id: "viewpoint",
    title: { de: "Viewpoint Adventure-Tour", en: "Viewpoint Adventure Tour" },
    duration: { de: "3–4 Stunden", en: "3–4 hours" },
    difficulty: { de: "Leicht–Mittel", en: "Easy–Moderate" },
    distance: "25 km",
    highlights: { de: "Panorama-Ausblicke", en: "Panoramic viewpoints" },
    bullets: {
      de: [
        "Erreiche die schönsten Aussichtspunkte rund um Lauterbrunnen",
        "Panorama-Ausblicke auf die Alpen und ins Tal",
        "Leitung durch fachkundigen lokalen Guide",
        "Geeignet für jedes Fahrkönnen",
      ],
      en: [
        "Reach the best viewpoints around Lauterbrunnen",
        "Panoramic views of the Alps and valley",
        "Led by an experienced local guide",
        "Suitable for all skill levels",
      ],
    },
    description: {
      de:
        "Start in Lauterbrunnen, zuerst zum Sausbachfall. Danach zum Aussichtspunkt Sulwald mit atemberaubendem Blick ins Tal und auf die Berge. Weiter ins idyllische Isenfluh. Auf dem Rückweg geniessen Sie den Blick auf den majestätischen Staubbachfall – ein perfekter Abschluss.",
      en:
        "Start in Lauterbrunnen, first to Sausbach Falls. Then to the Sulwald viewpoint with breathtaking valley and mountain views. Continue to the charming village of Isenfluh. On the way back, enjoy the majestic Staubbach Falls—an ideal finale.",
    },
    includes: {
      basic: {
        de: ["E-Bike", "Guide", "Kostenloser Helm", "Snacks & Drinks während der Tour", "20% Rabatt auf Souvenir T-Shirt", "20% Rabatt auf Bike Trikot"],
        en: ["E-Bike", "Guide", "Free helmet", "Snacks & drinks during the tour", "20% off souvenir T-shirt", "20% off bike jersey"],
      },
      premium: {
        de: ["E-Bike", "Guide", "Helm", "Snacks & Drinks während der Tour", "Kostenloses Souvenir T-Shirt", "Kostenloses Bike Trikot"],
        en: ["E-Bike", "Guide", "Helmet", "Snacks & drinks during the tour", "Free souvenir T-shirt", "Free bike jersey"],
      },
    },
        pricing: {
      currency: "CHF",
      depositPercent: 50,
      basic: { group_2_3: 350, group_4_plus: 250 },
      premium: { group_2_3: 450, group_4_plus: 350 },
    },
    bookingRules: {
      allowedWeekdays: ["WEDNESDAY", "SATURDAY", "SUNDAY"],
      minPeople: 2,
    },
  },
];
export const RENTAL_ROWS: RentalRow[] = [
  { category: { de: "MTB Hardtail", en: "MTB Hardtail" }, prices: { h1: 15, h2: 25, h4: 35, day1: 45 } },
  { category: { de: "MTB Fully", en: "MTB Full Suspension" }, prices: { h2: 30, h4: 45, day1: 55 } },
  { category: { de: "Road Bike / Gravel Bike", en: "Road / Gravel Bike" }, prices: { h2: 80, h4: 80, day1: 80, after4pm: 30 } },
  { category: { de: "E-Bike Citybike", en: "E-Bike City Bike" }, ageNote: { de: "(16+)", en: "(16+)" }, prices: { h1: 20, h2: 35, h4: 50, day1: 65 } },
  { category: { de: "E-Bike Hardtail", en: "E-Bike Hardtail" }, ageNote: { de: "(16+)", en: "(16+)" }, prices: { h1: 20, h2: 35, h4: 50, day1: 65 } },
  { category: { de: "E-Bike Fully", en: "E-Bike Full Suspension" }, ageNote: { de: "(16+)", en: "(16+)" }, prices: { h1: 30, h2: 50, h4: 65, day1: 75 } },
  { category: { de: "Kinder / Kids Bikes", en: "Kids Bikes" }, ageNote: { de: "(<13)", en: "(<13)" }, prices: { h1: 10, h2: 15, h4: 20, day1: 30 } },
  { category: { de: "Trailer «Follow me»", en: "Trailer “Follow me”" }, prices: { h2: 20, h4: 30, day1: 40 } },
];
export const BOOKING_RULES = {
  minPeople: 2,
  minAge: 16,
  allowedDays: ["WEDNESDAY", "SATURDAY", "SUNDAY"] as const,
  depositPercent: 50 as const,
};