"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClass, Card, ErrorMessage, inputClass, secondaryButtonClass } from "@/components/ui";
import type { Listing } from "@/lib/data";
import { createListing, updateListing, type ListingFormState } from "./actions";

type Props = { groupId: string; listing?: Listing };

export default function ListingForm({ groupId, listing }: Props) {
  const editing = Boolean(listing);
  const [state, action, pending] = useActionState<ListingFormState, FormData>(
    editing ? updateListing : createListing,
    {},
  );

  // After a failed save, keep what the user typed; otherwise show saved values.
  const value = (key: keyof Listing) => {
    if (state.values) return state.values[key] ?? "";
    const v = listing?.[key];
    return v === null || v === undefined ? "" : String(v);
  };
  const err = (key: string) => state.fieldErrors?.[key];

  const field = (
    key: keyof Listing,
    label: string,
    opts: {
      type?: string;
      placeholder?: string;
      hint?: string;
      required?: boolean;
      prefix?: string;
      step?: string;
      min?: number;
      inputMode?: "decimal" | "numeric";
      className?: string;
    } = {},
  ) => (
    <label className={`flex flex-col gap-1.5 ${opts.className ?? ""}`}>
      <span className="text-sm font-medium">
        {label}
        {opts.required && <span className="text-accent"> *</span>}
      </span>
      <div className="relative">
        {opts.prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
            {opts.prefix}
          </span>
        )}
        <input
          name={key}
          type={opts.type ?? "text"}
          inputMode={opts.inputMode}
          step={opts.step}
          min={opts.min}
          required={opts.required}
          placeholder={opts.placeholder}
          defaultValue={value(key)}
          aria-invalid={Boolean(err(key))}
          className={`${inputClass} ${opts.prefix ? "pl-7" : ""} ${
            err(key) ? "border-red-400" : ""
          }`}
        />
      </div>
      {err(key) ? (
        <span className="text-xs text-red-700">{err(key)}</span>
      ) : (
        opts.hint && <span className="text-xs text-muted">{opts.hint}</span>
      )}
    </label>
  );

  const money = (key: keyof Listing, label: string, hint?: string, required = false) =>
    field(key, label, {
      type: "number",
      step: "0.01",
      min: 0,
      inputMode: "decimal",
      prefix: "$",
      placeholder: "0",
      hint,
      required,
    });

  // key forces the form to re-render with kept values after an error
  return (
    <form action={action} key={state.values ? JSON.stringify(state.values) : "initial"}>
      <input type="hidden" name="group_id" value={groupId} />
      {listing && <input type="hidden" name="id" value={listing.id} />}

      <div className="flex flex-col gap-5">
        <Card className="flex flex-col gap-4">
          <h2 className="font-semibold">The place</h2>
          {field("title", "Listing name", {
            required: true,
            placeholder: "e.g. The Grove, 3 bed townhouse",
          })}
          {field("address", "Address", {
            placeholder: "e.g. 1000 NE Colorado St, Pullman, WA",
            hint: "Used to find the distance to campus. Include the city.",
          })}
          {field("link", "Listing link", {
            placeholder: "https://…",
            hint: "Optional: the Apartments.com, Zillow or landlord page.",
          })}
          <div className="grid grid-cols-2 gap-4">
            {field("bedrooms", "Bedrooms", {
              type: "number",
              min: 1,
              step: "1",
              inputMode: "numeric",
              required: true,
            })}
            {field("bathrooms", "Bathrooms", {
              type: "number",
              min: 0,
              step: "0.5",
              inputMode: "decimal",
              placeholder: "1",
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="font-semibold">Monthly costs</h2>
            <p className="text-sm text-muted">Totals for the whole place, not per person.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {money("rent", "Rent", undefined, true)}
            {money("utilities", "Utilities (estimate)", "Power, water, internet…")}
            {money("parking", "Parking", "Total for all spots")}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="font-semibold">Move-in</h2>
            <p className="text-sm text-muted">One-time costs and lease dates.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {money("deposit", "Security deposit")}
            {money("fees", "Fees", "Application, admin, pet…")}
            {field("lease_start", "Lease starts", { type: "date" })}
            {field("lease_end", "Lease ends", { type: "date" })}
          </div>
        </Card>

        <Card className="flex flex-col gap-2">
          <label htmlFor="notes" className="text-sm font-medium">
            Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={value("notes")}
            placeholder="Pets allowed? In-unit laundry? How was the tour?"
            className={inputClass}
          />
        </Card>

        <ErrorMessage message={state.error} />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link
            href={listing ? `/groups/${groupId}/listings/${listing.id}` : `/groups/${groupId}`}
            className={secondaryButtonClass}
          >
            Cancel
          </Link>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "Saving and finding address…" : editing ? "Save changes" : "Save listing"}
          </button>
        </div>
      </div>
    </form>
  );
}
