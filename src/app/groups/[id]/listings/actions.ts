"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { geocode, milesToCampus } from "@/lib/geo";
import { createClient } from "@/lib/supabase/server";

export type ListingFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

// Read and check the listing form. Returns either clean values or errors.
function parseListing(fd: FormData) {
  const values = Object.fromEntries(
    [
      "title", "address", "link", "notes", "rent", "bedrooms", "bathrooms",
      "utilities", "parking", "deposit", "fees", "lease_start", "lease_end",
    ].map((k) => [k, text(fd, k)]),
  );
  const fieldErrors: Record<string, string> = {};

  const num = (key: string, { required = false, min = 0, max = 1_000_000, int = false } = {}) => {
    const raw = values[key].replace(/[$,\s]/g, "");
    if (!raw) {
      if (required) fieldErrors[key] = "Required.";
      return 0;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
      fieldErrors[key] = int ? `Enter a whole number from ${min} to ${max}.` : "Enter a valid amount.";
      return 0;
    }
    return n;
  };

  if (!values.title) fieldErrors.title = "Give the listing a name.";
  if (values.title.length > 120) fieldErrors.title = "Keep it under 120 characters.";

  const rent = num("rent", { required: true });
  if (!fieldErrors.rent && rent <= 0) fieldErrors.rent = "Rent must be more than $0.";
  const bedrooms = num("bedrooms", { required: true, min: 1, max: 10, int: true });
  const bathrooms = num("bathrooms", { max: 10 });
  const utilities = num("utilities");
  const parking = num("parking");
  const deposit = num("deposit");
  const fees = num("fees");

  // Only allow real web links, so a listing link can't run code when clicked.
  let link = values.link;
  if (link) {
    if (!/^https?:\/\//i.test(link)) link = `https://${link}`;
    try {
      const u = new URL(link);
      if (!["http:", "https:"].includes(u.protocol)) throw new Error();
    } catch {
      fieldErrors.link = "Enter a web address, like https://www.apartments.com/…";
    }
  }

  const leaseStart = values.lease_start || null;
  const leaseEnd = values.lease_end || null;
  if (leaseStart && leaseEnd && leaseEnd <= leaseStart) {
    fieldErrors.lease_end = "Lease end must be after the start.";
  }

  return {
    values,
    fieldErrors,
    row: {
      title: values.title,
      address: values.address,
      link,
      notes: values.notes.slice(0, 2000),
      rent,
      bedrooms,
      bathrooms: values.bathrooms ? bathrooms : 1,
      utilities,
      parking,
      deposit,
      fees,
      lease_start: leaseStart,
      lease_end: leaseEnd,
    },
  };
}

// Look up the address and work out distance to campus.
async function locate(address: string) {
  const point = address ? await geocode(address) : null;
  return point
    ? { lat: point.lat, lon: point.lon, distance_miles: milesToCampus(point) }
    : { lat: null, lon: null, distance_miles: null };
}

export async function createListing(
  _prev: ListingFormState,
  fd: FormData,
): Promise<ListingFormState> {
  const groupId = text(fd, "group_id");
  const { values, fieldErrors, row } = parseListing(fd);
  if (Object.keys(fieldErrors).length) {
    return { error: "Please fix the highlighted fields.", fieldErrors, values };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const location = await locate(row.address);
  const { data, error } = await supabase
    .from("listings")
    .insert({ ...row, ...location, group_id: groupId, created_by: user.id })
    .select("id")
    .single();
  if (error || !data) return { error: "Couldn't save the listing. Please try again.", values };

  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}/listings/${data.id}?saved=1`);
}

export async function updateListing(
  _prev: ListingFormState,
  fd: FormData,
): Promise<ListingFormState> {
  const groupId = text(fd, "group_id");
  const id = text(fd, "id");
  const { values, fieldErrors, row } = parseListing(fd);
  if (Object.keys(fieldErrors).length) {
    return { error: "Please fix the highlighted fields.", fieldErrors, values };
  }

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("listings")
    .select("address, distance_miles")
    .eq("id", id)
    .maybeSingle();
  if (!current) return { error: "This listing no longer exists.", values };

  // Only look the address up again if it changed (or never resolved).
  const needsLookup = current.address !== row.address || current.distance_miles === null;
  const location = needsLookup ? await locate(row.address) : {};

  const { error } = await supabase
    .from("listings")
    .update({ ...row, ...location })
    .eq("id", id);
  if (error) return { error: "Couldn't save your changes. Please try again.", values };

  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}/listings/${id}?saved=1`);
}

export async function setArchived(fd: FormData) {
  const groupId = text(fd, "group_id");
  const id = text(fd, "id");
  const archived = text(fd, "archived") === "true";
  const supabase = await createClient();
  await supabase.from("listings").update({ archived }).eq("id", id);
  revalidatePath(`/groups/${groupId}`);
  revalidatePath(`/groups/${groupId}/listings/${id}`);
}

export async function deleteListing(fd: FormData) {
  const groupId = text(fd, "group_id");
  const id = text(fd, "id");
  const supabase = await createClient();
  // The database only lets the listing's creator delete it.
  await supabase.from("listings").delete().eq("id", id);
  revalidatePath(`/groups/${groupId}`);
  redirect(`/groups/${groupId}`);
}
