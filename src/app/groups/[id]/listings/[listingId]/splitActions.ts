"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/data";
import { SPLIT_METHODS, type RoomInput, type SplitMethod } from "@/lib/split";
import { createClient } from "@/lib/supabase/server";

export type SaveSplitInput = {
  groupId: string;
  listingId: string;
  method: SplitMethod;
  bathPremium: number;
  rooms: RoomInput[];
};

const cleanNumber = (n: unknown, max: number) => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? Math.min(v, max) : null;
};

// Save the split method and the full list of rooms for a listing.
// Rooms removed in the editor are deleted; new ones are added.
export async function saveSplit(input: SaveSplitInput): Promise<{ error?: string }> {
  const { groupId, listingId } = input;
  if (!isUuid(listingId)) return { error: "Unknown listing." };
  if (!SPLIT_METHODS.some((m) => m.value === input.method)) return { error: "Unknown split method." };
  if (input.rooms.length > 12) return { error: "A listing can have at most 12 rooms." };

  const supabase = await createClient();

  const premium = Math.max(0, Math.min(Number(input.bathPremium) || 0, 100000));
  const { data: updated, error: listingError } = await supabase
    .from("listings")
    .update({ split_method: input.method, bath_premium: premium })
    .eq("id", listingId)
    .select("id");
  if (listingError || !updated?.length) return { error: "Couldn't save. Are you still in this group?" };

  // Stagger timestamps so rooms keep the order they have in the editor.
  const start = Date.now();
  const rows = input.rooms.map((r, i) => ({
    ...(r.id && isUuid(r.id) ? { id: r.id } : {}),
    listing_id: listingId,
    roommate_name: String(r.roommate_name ?? "").trim().slice(0, 60),
    sqft: cleanNumber(r.sqft, 100000),
    private_bath: Boolean(r.private_bath),
    has_parking: Boolean(r.has_parking),
    income: cleanNumber(r.income, 10000000),
    created_at: new Date(start + i).toISOString(),
  }));

  const keepIds = rows.flatMap((r) => ("id" in r && r.id ? [r.id] : []));
  let del = supabase.from("rooms").delete().eq("listing_id", listingId);
  if (keepIds.length) del = del.not("id", "in", `(${keepIds.join(",")})`);
  const { error: deleteError } = await del;
  if (deleteError) return { error: "Couldn't save the rooms. Please try again." };

  const existing = rows.filter((r) => "id" in r);
  const added = rows.filter((r) => !("id" in r));
  if (existing.length) {
    const { error } = await supabase.from("rooms").upsert(existing);
    if (error) return { error: "Couldn't save the rooms. Please try again." };
  }
  if (added.length) {
    const { error } = await supabase.from("rooms").insert(added);
    if (error) return { error: "Couldn't save the rooms. Please try again." };
  }

  revalidatePath(`/groups/${groupId}`);
  revalidatePath(`/groups/${groupId}/listings/${listingId}`);
  return {};
}
