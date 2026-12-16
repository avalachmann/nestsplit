// Rent split math. Pure functions with no database access, so the same code runs
// in the browser (live preview while editing) and on the server (pages).
// All money is handled in whole cents so shares always add up exactly.

export type SplitMethod = "equal" | "size" | "features" | "income";

export const SPLIT_METHODS: { value: SplitMethod; label: string; description: string }[] = [
  { value: "equal", label: "Equal", description: "Everyone pays the same rent." },
  { value: "size", label: "By room size", description: "Rent in proportion to each room's square footage." },
  {
    value: "features",
    label: "By features",
    description: "Rooms with a private bathroom pay an extra amount; everyone else pays less.",
  },
  { value: "income", label: "By income", description: "Rent in proportion to each person's income." },
];

export type RoomInput = {
  id?: string;
  roommate_name: string;
  sqft: number | null;
  private_bath: boolean;
  has_parking: boolean;
  income: number | null;
};

export type CostInput = {
  rent: number;
  utilities: number;
  parking: number;
  deposit: number;
  fees: number;
  split_method: SplitMethod;
  bath_premium: number;
};

export type Share = {
  index: number;
  name: string;
  rent: number;
  utilities: number;
  parking: number;
  monthly: number; // rent + utilities + parking
  moveIn: number; // first month's rent share + share of deposit and fees
};

export type SplitResult =
  | { ok: true; shares: Share[]; total: number; rentTotal: number; min: number; max: number }
  | { ok: false; error: string };

const toCents = (n: number) => Math.round((Number(n) || 0) * 100);

// Divide a whole number of cents by weights so the parts add up exactly
// (largest-remainder rounding).
export function allocate(totalCents: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  if (sum <= 0) return allocate(totalCents, weights.map(() => 1));
  const exact = weights.map((w) => (totalCents * w) / sum);
  const floors = exact.map(Math.floor);
  let left = totalCents - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

const roomLabel = (r: RoomInput, i: number) => r.roommate_name.trim() || `Room ${i + 1}`;

// Work out each person's share of a listing's costs.
export function computeSplit(cost: CostInput, rooms: RoomInput[]): SplitResult {
  const n = rooms.length;
  if (n === 0) return { ok: false, error: "Add at least one room to split the rent." };

  const rentCents = toCents(cost.rent);
  let rentShares: number[];

  switch (cost.split_method) {
    case "size": {
      const missing = rooms.findIndex((r) => !r.sqft || r.sqft <= 0);
      if (missing >= 0)
        return {
          ok: false,
          error: `Enter the square footage for ${roomLabel(rooms[missing], missing)} to split by room size.`,
        };
      rentShares = allocate(rentCents, rooms.map((r) => Number(r.sqft)));
      break;
    }
    case "income": {
      const missing = rooms.findIndex((r) => !r.income || r.income <= 0);
      if (missing >= 0)
        return {
          ok: false,
          error: `Enter a monthly income for ${roomLabel(rooms[missing], missing)} to split by income.`,
        };
      rentShares = allocate(rentCents, rooms.map((r) => Number(r.income)));
      break;
    }
    case "features": {
      const premium = toCents(cost.bath_premium);
      const withBath = rooms.filter((r) => r.private_bath).length;
      const base = rentCents - premium * withBath;
      if (base < 0)
        return {
          ok: false,
          error: "The private bathroom premiums add up to more than the rent. Lower the premium.",
        };
      const baseShares = allocate(base, rooms.map(() => 1));
      rentShares = baseShares.map((b, i) => b + (rooms[i].private_bath ? premium : 0));
      break;
    }
    default:
      rentShares = allocate(rentCents, rooms.map(() => 1));
  }

  // Utilities: split equally. Parking: split among people who need a spot
  // (or equally if nobody is marked).
  const utilShares = allocate(toCents(cost.utilities), rooms.map(() => 1));
  const parkers = rooms.map((r) => (r.has_parking ? 1 : 0));
  const parkShares = allocate(
    toCents(cost.parking),
    parkers.some(Boolean) ? parkers : rooms.map(() => 1),
  );
  const oneTimeShares = allocate(toCents(cost.deposit) + toCents(cost.fees), rooms.map(() => 1));

  const shares: Share[] = rooms.map((r, i) => {
    const monthly = rentShares[i] + utilShares[i] + parkShares[i];
    return {
      index: i,
      name: roomLabel(r, i),
      rent: rentShares[i] / 100,
      utilities: utilShares[i] / 100,
      parking: parkShares[i] / 100,
      monthly: monthly / 100,
      moveIn: (rentShares[i] + oneTimeShares[i]) / 100,
    };
  });

  const monthlies = shares.map((s) => s.monthly);
  return {
    ok: true,
    shares,
    total: monthlies.reduce((a, b) => a + b, 0),
    rentTotal: rentShares.reduce((a, b) => a + b, 0) / 100,
    min: Math.min(...monthlies),
    max: Math.max(...monthlies),
  };
}

// Cost per person used on cards and the compare page: the real split when rooms
// are set up, otherwise an even split across bedrooms.
export function perPersonSummary(
  cost: CostInput & { bedrooms: number },
  rooms: RoomInput[],
) {
  const monthlyTotal = cost.rent + cost.utilities + cost.parking;
  if (rooms.length) {
    const result = computeSplit(cost, rooms);
    if (result.ok) {
      return {
        average: result.total / rooms.length,
        min: result.min,
        max: result.max,
        people: rooms.length,
        basis: "split" as const,
      };
    }
  }
  const people = Math.max(1, cost.bedrooms);
  const even = monthlyTotal / people;
  return { average: even, min: even, max: even, people, basis: "even" as const };
}
