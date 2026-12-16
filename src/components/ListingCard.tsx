import Link from "next/link";
import type { Listing } from "@/lib/data";
import { miles, money, plural, shortDate } from "@/lib/format";
import { perPersonSummary, SPLIT_METHODS } from "@/lib/split";

// Monthly total for the whole place: rent + utilities + parking.
export const monthlyTotal = (l: Listing) => l.rent + l.utilities + l.parking;

// Listing summary card for the group page.
export default function ListingCard({ listing: l, groupId }: { listing: Listing; groupId: string }) {
  const s = perPersonSummary(l, l.rooms);
  const methodLabel = SPLIT_METHODS.find((m) => m.value === l.split_method)?.label.toLowerCase();

  return (
    <Link
      href={`/groups/${groupId}/listings/${l.id}`}
      className={`group flex flex-col gap-3 rounded-xl border border-line bg-white p-5 transition hover:border-brand hover:shadow-sm ${
        l.archived ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold group-hover:text-brand">{l.title}</h3>
          <p className="truncate text-sm text-muted">{l.address || "No address"}</p>
        </div>
        {l.archived && (
          <span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-muted">
            Archived
          </span>
        )}
      </div>

      <div>
        <p className="text-2xl font-bold">
          {s.min === s.max ? money(s.max) : `${money(s.min)}–${money(s.max)}`}
          <span className="text-sm font-normal text-muted"> /person</span>
        </p>
        <p className="text-xs text-muted">
          {money(monthlyTotal(l))}/mo total,{" "}
          {s.basis === "split"
            ? `split ${methodLabel === "equal" ? "equally" : methodLabel} among ${plural(s.people, "person")}`
            : `split ${l.bedrooms} ways evenly`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-brand-light px-2.5 py-1 font-medium text-brand-dark">
          {miles(l.distance_miles)}
        </span>
        <span className="rounded-full bg-black/5 px-2.5 py-1">
          {plural(l.bedrooms, "bed")} · {plural(l.bathrooms, "bath")}
        </span>
        {l.lease_start && (
          <span className="rounded-full bg-black/5 px-2.5 py-1">
            Starts {shortDate(l.lease_start)}
          </span>
        )}
        {l.votes.length > 0 && (
          <span className="rounded-full bg-black/5 px-2.5 py-1">
            👍 {l.votes.filter((v) => v.value === 1).length} · 👎{" "}
            {l.votes.filter((v) => v.value === -1).length}
          </span>
        )}
      </div>
    </Link>
  );
}
