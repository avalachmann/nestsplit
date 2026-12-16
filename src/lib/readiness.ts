// Move-in readiness: will a member's savings cover their move-in cost by the
// lease start? Pure functions, no database access.
//
// The database function group_readiness() uses the same rule (a month = 30 days),
// so a member's private status and the group's ready/not-ready view always agree.

import type { Listing } from "@/lib/data";
import { computeSplit } from "@/lib/split";

const DAY = 24 * 60 * 60 * 1000;

// Today's date as yyyy-mm-dd (UTC), matching Postgres current_date on Supabase.
export const todayIso = () => new Date().toISOString().slice(0, 10);

const toUtc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export function daysUntil(iso: string | null, today = todayIso()) {
  if (!iso) return 0;
  return Math.max(0, Math.round((toUtc(iso) - toUtc(today)) / DAY));
}

const addDays = (iso: string, days: number) =>
  new Date(toUtc(iso) + days * DAY).toISOString().slice(0, 10);

export type Readiness = {
  needed: number;
  byDate: string; // lease start, or today if none is set
  projected: number; // savings expected by that date
  ready: boolean;
  short: number; // how much is missing by that date (0 if ready)
  coveredOn: string | null; // date savings reach the need; null if never at this rate
};

export function readiness(
  needed: number,
  currentSavings: number,
  monthlySavings: number,
  leaseStart: string | null,
  today = todayIso(),
): Readiness {
  const byDate = leaseStart && leaseStart > today ? leaseStart : today;
  const months = daysUntil(byDate, today) / 30;
  const projected = currentSavings + monthlySavings * months;
  const ready = projected >= needed;

  let coveredOn: string | null = null;
  if (currentSavings >= needed) coveredOn = today;
  else if (monthlySavings > 0) {
    const daysNeeded = Math.ceil(((needed - currentSavings) / monthlySavings) * 30);
    coveredOn = addDays(today, daysNeeded);
  }

  return {
    needed,
    byDate,
    projected,
    ready,
    short: ready ? 0 : Math.round((needed - projected) * 100) / 100,
    coveredOn,
  };
}

const normalize = (s: string) => s.trim().toLowerCase();

// What one member owes at move-in: their room's share if a room carries their
// name, otherwise an even share of first month's rent, deposit and fees.
export function moveInNeedFor(listing: Listing, displayName: string) {
  const people = listing.rooms.length || Math.max(1, listing.bedrooms);
  const even = (listing.rent + listing.deposit + listing.fees) / people;

  if (listing.rooms.length) {
    const split = computeSplit(listing, listing.rooms);
    const index = listing.rooms.findIndex(
      (r) => normalize(r.roommate_name) === normalize(displayName) && normalize(displayName) !== "",
    );
    if (split.ok && index >= 0) {
      return { amount: split.shares[index].moveIn, basis: "room" as const };
    }
  }
  return { amount: Math.round(even * 100) / 100, basis: "even" as const };
}
