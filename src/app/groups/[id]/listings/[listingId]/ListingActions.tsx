"use client";

import Link from "next/link";
import { secondaryButtonClass } from "@/components/ui";
import { deleteListing, setArchived } from "../actions";

export default function ListingActions({
  groupId,
  id,
  title,
  archived,
  canDelete,
}: {
  groupId: string;
  id: string;
  title: string;
  archived: boolean;
  canDelete: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/groups/${groupId}/listings/${id}/edit`} className={secondaryButtonClass}>
        Edit
      </Link>
      <form action={setArchived}>
        <input type="hidden" name="group_id" value={groupId} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="archived" value={String(!archived)} />
        <button type="submit" className={secondaryButtonClass}>
          {archived ? "Restore" : "Archive"}
        </button>
      </form>
      {canDelete && (
        <form
          action={deleteListing}
          onSubmit={(e) => {
            if (
              !window.confirm(
                `Delete "${title}"? Its rooms and votes will be removed too. This can't be undone.`,
              )
            )
              e.preventDefault();
          }}
        >
          <input type="hidden" name="group_id" value={groupId} />
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            className="rounded-lg border border-red-200 px-4 py-2.5 font-medium text-red-700 hover:bg-red-50"
          >
            Delete
          </button>
        </form>
      )}
    </div>
  );
}
