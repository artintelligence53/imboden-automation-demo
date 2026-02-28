import { BOOKING_RULES, PackageTier, TourId, TOURS } from "@/lib/products";

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function formatCHF(n: number) {
  return `${Math.round(n)}.–`;
}

export function getTourById(id: TourId) {
  const t = TOURS.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown tourId: ${id}`);
  return t;
}

export function tourPricePerPerson(tourId: TourId, tier: PackageTier, people: number) {
  const tour = getTourById(tourId);
  const p = clamp(people, BOOKING_RULES.minPeople, 99);
  return p <= 3 ? tour.pricing[tier].group_2_3 : tour.pricing[tier].group_4_plus;
}

export function tourTotals(tourId: TourId, tier: PackageTier, people: number) {
  const per = tourPricePerPerson(tourId, tier, people);
  const p = clamp(people, BOOKING_RULES.minPeople, 99);
  const total = per * p;
  const deposit = Math.round((total * BOOKING_RULES.depositPercent) / 100);
  const restOnSite = total - deposit;
  return { per, people: p, total, deposit, restOnSite };
}