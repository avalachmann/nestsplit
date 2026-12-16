"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type SavingsState = { error?: string; saved?: boolean };

const amount = (v: FormDataEntryValue | null) => {
  const raw = String(v ?? "").replace(/[$,\s]/g, "");
  if (!raw) return 0;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? n : NaN;
};

// Save the signed-in user's private savings for a group.
export async function saveSavings(_prev: SavingsState, fd: FormData): Promise<SavingsState> {
  const groupId = String(fd.get("group_id") ?? "");
  if (!isUuid(groupId)) return { error: "Unknown group." };
  const current = amount(fd.get("current_savings"));
  const monthly = amount(fd.get("monthly_savings"));
  if (Number.isNaN(current) || Number.isNaN(monthly)) return { error: "Enter amounts in dollars." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please log in again." };

  const { error } = await supabase.from("savings").upsert(
    {
      group_id: groupId,
      user_id: user.id,
      current_savings: current,
      monthly_savings: monthly,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "group_id,user_id" },
  );
  if (error) return { error: "Couldn't save. Please try again." };

  revalidatePath(`/groups/${groupId}`, "layout");
  return { saved: true };
}
