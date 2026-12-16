"use client";

import { useActionState } from "react";
import { buttonClass, ErrorMessage } from "@/components/ui";
import { joinGroup, type FormState } from "@/app/groups/actions";

export default function JoinForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinGroup, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="code" value={code} />
      <ErrorMessage message={state.error} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Joining…" : "Join group"}
      </button>
    </form>
  );
}
