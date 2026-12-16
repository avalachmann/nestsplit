"use client";

import { useActionState } from "react";
import { buttonClass, ErrorMessage, inputClass } from "@/components/ui";
import type { Savings } from "@/lib/data";
import { saveSavings, type SavingsState } from "./savingsActions";

// Private savings entry. Only the signed-in member can see these amounts.
export default function SavingsForm({ groupId, savings }: { groupId: string; savings: Savings | null }) {
  const [state, action, pending] = useActionState<SavingsState, FormData>(saveSavings, {});

  const moneyInput = (name: string, label: string, value?: number) => (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      <span className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">$</span>
        <input
          name={name}
          type="number"
          min={0}
          step="1"
          inputMode="decimal"
          defaultValue={value ?? ""}
          placeholder="0"
          className={`${inputClass} pl-7`}
        />
      </span>
    </label>
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="group_id" value={groupId} />
      <div className="grid grid-cols-2 gap-2">
        {moneyInput("current_savings", "Saved now", savings?.current_savings)}
        {moneyInput("monthly_savings", "Saving per month", savings?.monthly_savings)}
      </div>
      <ErrorMessage message={state.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : savings ? "Update my savings" : "Save my savings"}
      </button>
      {state.saved && (
        <p className="text-xs text-brand-dark">Saved. Each listing now shows whether you&rsquo;re on track.</p>
      )}
    </form>
  );
}
