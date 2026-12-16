"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

// Create or change the signed-in user's vote (one per person per listing).
export async function castVote(input: {
  groupId: string;
  listingId: string;
  value: 1 | -1;
  comment: string;
}): Promise<{ error?: string }> {
  if (!isUuid(input.listingId)) return { error: "Unknown listing." };
  if (input.value !== 1 && input.value !== -1) return { error: "Pick thumbs up or down." };
  const comment = String(input.comment ?? "").trim().slice(0, 500);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please log in again." };

  const { error } = await supabase
    .from("votes")
    .upsert(
      { listing_id: input.listingId, user_id: user.id, value: input.value, comment },
      { onConflict: "listing_id,user_id" },
    );
  if (error) return { error: "Couldn't save your vote. Please try again." };

  revalidatePath(`/groups/${input.groupId}`, "layout");
  return {};
}

// Remove the signed-in user's vote.
export async function deleteVote(input: {
  groupId: string;
  listingId: string;
}): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please log in again." };

  const { error } = await supabase
    .from("votes")
    .delete()
    .eq("listing_id", input.listingId)
    .eq("user_id", user.id);
  if (error) return { error: "Couldn't remove your vote." };

  revalidatePath(`/groups/${input.groupId}`, "layout");
  return {};
}
