"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string };

// Make a new group. The database adds the creator as the first member.
export async function createGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give your group a name." };
  if (name.length > 80) return { error: "Keep the name under 80 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_group", { group_name: name });
  if (error || !data) return { error: "Couldn't create the group. Please try again." };

  redirect(`/groups/${data}`);
}

// Join a group from an invite link.
export async function joinGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const code = String(formData.get("code") ?? "").trim();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_group", { code });
  if (error || !data) return { error: "That invite link isn't valid anymore." };

  revalidatePath("/groups");
  redirect(`/groups/${data}`);
}

// Rename a group (creator only; the database enforces this).
export async function renameGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "The name can't be empty." };
  if (name.length > 80) return { error: "Keep the name under 80 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("groups").update({ name }).eq("id", id).select("id");
  if (error || !data?.length) return { error: "Only the group's creator can rename it." };

  revalidatePath(`/groups/${id}`);
  return {};
}

// Leave a group.
export async function leaveGroup(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("group_members").delete().eq("group_id", id).eq("user_id", user.id);
  revalidatePath("/groups");
  redirect("/groups");
}

// Delete a group and everything in it (creator only; the database enforces this).
export async function deleteGroup(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("groups").delete().eq("id", id);
  revalidatePath("/groups");
  redirect("/groups");
}
