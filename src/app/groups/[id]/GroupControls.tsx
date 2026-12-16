"use client";

import { useActionState, useEffect, useState } from "react";
import {
  buttonClass,
  ErrorMessage,
  inputClass,
  secondaryButtonClass,
} from "@/components/ui";
import { deleteGroup, leaveGroup, renameGroup, type FormState } from "../actions";

// Shows the invite link with a one-click copy button.
export function InviteLink({ code }: { code: string }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the site address is only known in the browser
  useEffect(() => setOrigin(window.location.origin), []);
  const link = `${origin}/join/${code}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this invite link:", link);
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        readOnly
        value={origin ? link : ""}
        aria-label="Invite link"
        onFocus={(e) => e.currentTarget.select()}
        className={`${inputClass} font-mono text-sm`}
      />
      <button type="button" onClick={copy} className={`${buttonClass} shrink-0`}>
        {copied ? "Copied!" : "Copy invite link"}
      </button>
    </div>
  );
}

// Rename form (shown to the group's creator).
export function RenameGroupForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(renameGroup, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor="rename" className="text-sm font-medium">
        Group name
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="rename"
          name="name"
          defaultValue={name}
          required
          maxLength={80}
          className={inputClass}
        />
        <button type="submit" disabled={pending} className={`${secondaryButtonClass} shrink-0`}>
          {pending ? "Saving…" : "Rename"}
        </button>
      </div>
      <ErrorMessage message={state.error} />
    </form>
  );
}

// Leave or delete, each with a confirmation first.
export function DangerButton({
  id,
  kind,
  groupName,
}: {
  id: string;
  kind: "leave" | "delete";
  groupName: string;
}) {
  const isDelete = kind === "delete";
  return (
    <form
      action={isDelete ? deleteGroup : leaveGroup}
      onSubmit={(e) => {
        const message = isDelete
          ? `Delete "${groupName}" for everyone? Its listings, rooms and votes will be removed. This can't be undone.`
          : `Leave "${groupName}"? You'll need the invite link to rejoin.`;
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50"
      >
        {isDelete ? "Delete group" : "Leave group"}
      </button>
    </form>
  );
}
