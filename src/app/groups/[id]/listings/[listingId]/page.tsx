import Link from "next/link";
import { notFound } from "next/navigation";
import { monthlyTotal } from "@/components/ListingCard";
import { Card } from "@/components/ui";
import { getGroup, getListing, getVotes } from "@/lib/data";
import { miles, money, plural, shortDate } from "@/lib/format";
import { perPersonSummary } from "@/lib/split";
import { getUser } from "@/lib/supabase/server";
import ListingActions from "./ListingActions";
import SplitEditor from "./SplitEditor";
import ReadinessPanel from "./ReadinessPanel";
import VotePanel from "./VotePanel";

export default async function ListingPage({
  params,
  searchParams,
}: PageProps<"/groups/[id]/listings/[listingId]">) {
  const { id, listingId } = await params;
  const { saved } = await searchParams;
  const [user, listing, groupResult] = await Promise.all([
    getUser(),
    getListing(listingId),
    getGroup(id),
  ]);
  if (!listing || !groupResult || listing.group_id !== id) notFound();

  const l = listing;
  const votes = await getVotes(l.id, groupResult.members);
  const addedBy =
    groupResult.members.find((m) => m.user_id === l.created_by)?.display_name ?? "a former member";
  const moveIn = l.deposit + l.fees + l.rent; // deposit, fees and first month's rent
  const summary = perPersonSummary(l, l.rooms);
  const perPersonLabel =
    summary.basis === "split" ? "Cost per person (your split)" : "Even split per person";

  const stat = (label: string, value: string, sub?: string) => (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link href={`/groups/${id}`} className="text-sm text-muted hover:text-brand">
          ← {groupResult.group.name}
        </Link>

        {saved === "1" && (
          <p className="rounded-lg bg-brand-light px-3 py-2 text-sm text-brand-dark">
            Listing saved.
            {l.address && l.distance_miles === null &&
              " We couldn't find that address on the map, so distance to campus is unknown. Try adding the city and state."}
          </p>
        )}
        {l.archived && (
          <p className="rounded-lg bg-black/5 px-3 py-2 text-sm text-muted">
            This listing is archived. It&rsquo;s hidden from the group&rsquo;s main list.
          </p>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{l.title}</h1>
            <p className="text-muted">{l.address || "No address"}</p>
            <p className="mt-1 text-xs text-muted">Added by {addedBy}</p>
          </div>
          <ListingActions
            groupId={id}
            id={l.id}
            title={l.title}
            archived={l.archived}
            canDelete={l.created_by === user?.id}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex flex-col gap-1 sm:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {perPersonLabel}
          </p>
          <p className="text-3xl font-bold text-brand">
            {summary.min === summary.max
              ? money(summary.max)
              : `${money(summary.min)}–${money(summary.max)}`}
          </p>
          <p className="text-xs text-muted">
            {money(monthlyTotal(l))}/mo total
            {summary.basis === "split"
              ? `, ${plural(summary.people, "person")}`
              : ` ÷ ${plural(l.bedrooms, "bedroom")}`}
          </p>
        </Card>
        <Card className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-3">
          {stat("Rent", money(l.rent), "per month")}
          {stat("Utilities", money(l.utilities), "per month, estimate")}
          {stat("Parking", money(l.parking), "per month")}
          {stat("Distance", miles(l.distance_miles).replace(" to campus", ""), "to WSU campus (CUB)")}
          {stat("Size", `${l.bedrooms} bd · ${l.bathrooms} ba`)}
          {stat(
            "Lease",
            l.lease_start ? shortDate(l.lease_start) : "Not set",
            l.lease_end ? `to ${shortDate(l.lease_end)}` : undefined,
          )}
        </Card>
      </div>

      <SplitEditor
        groupId={id}
        listingId={l.id}
        cost={{
          rent: l.rent,
          utilities: l.utilities,
          parking: l.parking,
          deposit: l.deposit,
          fees: l.fees,
        }}
        bedrooms={l.bedrooms}
        initialMethod={l.split_method}
        initialPremium={l.bath_premium}
        initialRooms={l.rooms}
        memberNames={groupResult.members.map((m) => m.display_name)}
      />

      <VotePanel
        key={votes.find((v) => v.user_id === user?.id)?.updated_at ?? "none"}
        groupId={id}
        listingId={l.id}
        userId={user?.id ?? ""}
        votes={votes}
        memberCount={groupResult.members.length}
      />

      <ReadinessPanel listing={l} members={groupResult.members} userId={user?.id ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Move-in costs</h2>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Security deposit</dt>
              <dd>{money(l.deposit)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Fees</dt>
              <dd>{money(l.fees)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">First month&rsquo;s rent</dt>
              <dd>{money(l.rent)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 font-semibold">
              <dt>Total due at move-in</dt>
              <dd>{money(moveIn)}</dd>
            </div>
            <div className="flex justify-between text-muted">
              <dt>Per person</dt>
              <dd>
                {summary.basis === "split"
                  ? "See each person below"
                  : `${money(moveIn / Math.max(1, l.bedrooms))} (even split)`}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">Notes</h2>
          <p className="whitespace-pre-wrap text-sm text-muted">{l.notes || "No notes yet."}</p>
          {l.link && (
            <a
              href={l.link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto text-sm font-medium text-brand hover:underline"
            >
              View original listing ↗
            </a>
          )}
        </Card>
      </div>
    </div>
  );
}
