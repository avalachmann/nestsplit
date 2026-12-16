"use client";

import { useActionState } from "react";
import { buttonClass, ErrorMessage, inputClass } from "@/components/ui";
import { createGroup, type FormState } from "./actions";

export default function CreateGroupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createGroup, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="group-name" className="text-sm font-medium">
        Start a new group
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="group-name"
          name="name"
          required
          maxLength={80}
          placeholder="e.g. Pullman House Hunt 2027"
          className={inputClass}
        />
        <button type="submit" disabled={pending} className={`${buttonClass} shrink-0`}>
          {pending ? "Creating…" : "Create group"}
        </button>
      </div>
      <ErrorMessage message={state.error} />
    </form>
  );
}
