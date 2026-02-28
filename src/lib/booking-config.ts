// src/lib/booking-config.ts
import type { TourId, PackageTier } from "@/lib/products";

/**
 * TOUR SLOT SYSTEM (Imboden Bike)
 * - Tours normally start at 09:00 or 14:00 (Zurich local)
 * - Regular operating days: Wed/Sat/Sun (Mi/Sa/So)
 * - Season boundaries: configurable (month/day)
 */

// Allowed start times (Zurich local)
export const TOUR_SLOTS = ["09:00", "14:00"] as const;
export type TourSlot = (typeof TOUR_SLOTS)[number];

// Regular tour days (Zurich weekday number): 0=Sun ... 6=Sat
export const REGULAR_TOUR_DAYS = new Set<number>([
  3, // Wed (Mi)
  6, // Sat (Sa)
  0, // Sun (So)
]);

// Opening hours (Zurich local) — used as hard guardrail
// Means: booking start time must be within those hours.
export const OPEN_HOUR = 8;  // 08:00
export const CLOSE_HOUR = 18; // 18:00

// Season boundaries (month/day, Zurich local)
export const SEASON_START = { month: 4, day: 1 };  // 01. April
export const SEASON_END = { month: 10, day: 31 };  // 31. Oktober

// Global max for online booking UI
export const MAX_PEOPLE = 13;

// Slot capacity strategy
// Enterprise: capacity can vary by tour / tier.
// If you want everything the same: keep it constant.
export const SLOT_CAPACITY_PER_TOUR: Record<TourId, number> = {
  waterfall: 13,
  viewpoint: 13,
};

export const SLOT_CAPACITY_PER_TIER: Record<PackageTier, number> = {
  basic: 13,
  premium: 13,
};

// Duration strategy (minutes)
export const TOUR_DURATION_MINUTES: Record<TourId, number> = {
  waterfall: 180, // 3h
  viewpoint: 180,
};

// How we define the "slot window":
// startAt -> endAt = startAt + duration
// For overlap checks we use (existing.startAt < endAt && existing.endAt > startAt)
export function getSlotCapacity(tourId: TourId, tier: PackageTier) {
  // pick strictest (min) to be safe
  return Math.min(SLOT_CAPACITY_PER_TOUR[tourId], SLOT_CAPACITY_PER_TIER[tier]);
}