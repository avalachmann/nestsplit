import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

export type Group = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
};

export type Member = { user_id: string; display_name: string; joined_at: string };

export type Listing = {
  id: string;
  group_id: string;
  created_by: string;
  title: string;
  address: string;
  link: string;
  notes: string;
  rent: number;
  bedrooms: number;
  bathrooms: number;
  utilities: number;
  parking: number;
  deposit: number;
  fees: number;
  lease_start: string | null;
  lease_end: string | null;
  lat: number | null;
  lon: number | null;
  distance_miles: number | null;
  split_method: "equal" | "size" | "features" | "income";
  bath_premium: number;
  archived: boolean;
  created_at: string;
  updated_at: string;
  rooms: Room[];
  votes: { value: number; user_id: string }[];
};

export type Vote = {
  id: string;
  user_id: string;
  value: 1 | -1;
  comment: string;
  created_at: string;
  updated_at: string;
  display_name: string;
};

export type Room = {
  id: string;
  listing_id: string;
  roommate_name: string;
  sqft: number | null;
  private_bath: boolean;
  has_parking: boolean;
  income: number | null;
  created_at: string;
};

const toRoom = (r: Record<string, unknown>): Room => ({
  ...(r as unknown as Room),
  sqft: r.sqft === null || r.sqft === undefined ? null : Number(r.sqft),
  income: r.income === null || r.income === undefined ? null : Number(r.income),
});

// Supabase returns numeric columns as strings; turn them into numbers.
const NUMERIC = [
  "rent",
  "bathrooms",
  "utilities",
  "parking",
  "deposit",
  "fees",
  "distance_miles",
  "bath_premium",
] as const;
function toListing(row: Record<string, unknown>): Listing {
  const out = { ...row } as Record<string, unknown>;
  for (const key of NUMERIC) {
    if (out[key] !== null && out[key] !== undefined) out[key] = Number(out[key]);
  }
  const rooms = ((row.rooms as Record<string, unknown>[] | undefined) ?? [])
    .map(toRoom)
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  out.rooms = rooms;
  out.votes = (row.votes as { value: number; user_id: string }[] | undefined) ?? [];
  return out as unknown as Listing;
}

// Listings in a group, newest first.
export async function getListings(groupId: string, includeArchived = false) {
  if (!isUuid(groupId)) return [];
  const supabase = await createClient();
  let query = supabase.from("listings").select("*, rooms(*), votes(value, user_id)").eq("group_id", groupId);
  if (!includeArchived) query = query.eq("archived", false);
  const { data } = await query.order("created_at", { ascending: false });
  return (data ?? []).map(toListing);
}

// One listing, or null if it doesn't exist or the user can't see it.
export async function getListing(id: string) {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select("*, rooms(*), votes(value, user_id)").eq("id", id).maybeSingle();
  return data ? toListing(data) : null;
}

// All groups the signed-in user belongs to, with member and listing counts.
export async function getMyGroups() {
  const supabase = await createClient();
  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, invite_code, created_by, created_at, group_members(count), listings(count)")
    .order("created_at", { ascending: false });

  return (groups ?? []).map((g) => ({
    ...(g as unknown as Group),
    memberCount: (g.group_members as unknown as { count: number }[])?.[0]?.count ?? 0,
    listingCount: (g.listings as unknown as { count: number }[])?.[0]?.count ?? 0,
  }));
}

// One group and its members, or null if it doesn't exist or the user isn't in it.
export async function getGroup(id: string) {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data: group } = await supabase
    .from("groups")
    .select("id, name, invite_code, created_by, created_at")
    .eq("id", id)
    .maybeSingle<Group>();
  if (!group) return null;

  const { data: memberRows } = await supabase
    .from("group_members")
    .select("user_id, joined_at")
    .eq("group_id", id)
    .order("joined_at");

  const ids = (memberRows ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id, display_name").in("id", ids)
    : { data: [] as { id: string; display_name: string }[] };
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

  const members: Member[] = (memberRows ?? []).map((m) => ({
    user_id: m.user_id,
    joined_at: m.joined_at,
    display_name: names.get(m.user_id) || "Roommate",
  }));

  return { group, members };
}

// Votes on a listing with voters' names, newest first.
export async function getVotes(listingId: string, members: Member[]): Promise<Vote[]> {
  if (!isUuid(listingId)) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("votes")
    .select("id, user_id, value, comment, created_at, updated_at")
    .eq("listing_id", listingId)
    .order("updated_at", { ascending: false });
  const names = new Map(members.map((m) => [m.user_id, m.display_name]));
  return (data ?? []).map((v) => ({
    ...(v as Omit<Vote, "display_name">),
    display_name: names.get(v.user_id) ?? "Former member",
  }));
}

export type Savings = { current_savings: number; monthly_savings: number; updated_at: string };

// The signed-in user's private savings for a group (only they can read it).
export async function getMySavings(groupId: string): Promise<Savings | null> {
  if (!isUuid(groupId)) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("savings")
    .select("current_savings, monthly_savings, updated_at")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();
  return data
    ? {
        current_savings: Number(data.current_savings),
        monthly_savings: Number(data.monthly_savings),
        updated_at: data.updated_at,
      }
    : null;
}

export type MemberStatus = "ready" | "not_ready" | "unknown";

// Ready / not ready / unknown for one member, without revealing amounts.
// The database compares the member's savings with what they need by the date.
export async function getMemberStatus(
  groupId: string,
  userId: string,
  needed: number,
  byDate: string,
): Promise<MemberStatus> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("group_readiness", {
    gid: groupId,
    needed,
    by_date: byDate,
  });
  const row = (data as { user_id: string; status: MemberStatus }[] | null)?.find(
    (r) => r.user_id === userId,
  );
  return row?.status ?? "unknown";
}
