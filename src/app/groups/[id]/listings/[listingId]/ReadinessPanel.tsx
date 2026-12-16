import Link from "next/link";
import { Card } from "@/components/ui";
import { getMemberStatus, getMySavings, type Listing, type Member, type MemberStatus } from "@/lib/data";
import { money, shortDate } from "@/lib/format";
import { moveInNeedFor, readiness, todayIso } from "@/lib/readiness";

const STATUS: Record<MemberStatus, { label: string; className: string }> = {
  ready: { label: "Ready", className: "bg-brand-light text-brand-dark" },
  not_ready: { label: "Not ready yet", className: "bg-amber-100 text-amber-800" },
  unknown: { label: "No savings entered", className: "bg-black/5 text-muted" },
};

// Use case 4: private move-in readiness for the signed-in member, and a
// ready / not ready view of the whole group (no dollar amounts shown).
export default async function ReadinessPanel({
  listing,
  members,
  userId,
}: {
  listing: Listing;
  members: Member[];
  userId: string;
}) {
  const today = todayIso();
  const byDate = listing.lease_start && listing.lease_start > today ? listing.lease_start : today;
  const me = members.find((m) => m.user_id === userId);
  const myNeed = moveInNeedFor(listing, me?.display_name ?? "");

  const [savings, statuses] = await Promise.all([
    getMySavings(listing.group_id),
    Promise.all(
      members.map(async (m) => ({
        member: m,
        status: await getMemberStatus(
          listing.group_id,
          m.user_id,
          moveInNeedFor(listing, m.display_name).amount,
          byDate,
        ),
      })),
    ),
  ]);

  const mine = savings
    ? readiness(myNeed.amount, savings.current_savings, savings.monthly_savings, listing.lease_start, today)
    : null;
  const readyCount = statuses.filter((s) => s.status === "ready").length;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Move-in readiness</h2>
          <p className="text-sm text-muted">
            Will everyone&rsquo;s savings cover their move-in cost
            {listing.lease_start ? ` by ${shortDate(listing.lease_start)}` : ""}?
          </p>
        </div>
        <span className="rounded-full bg-black/5 px-3 py-1 text-sm font-semibold">
          {readyCount} of {members.length} ready
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            You
            <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-muted">
              🔒 Only you see this
            </span>
          </h3>
          <dl className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Your move-in cost</dt>
              <dd className="font-semibold">{money(myNeed.amount, true)}</dd>
            </div>
          </dl>
          <p className="-mt-2 text-xs text-muted">
              {myNeed.basis === "room"
                ? "Your rent share for the first month plus your share of the deposit and fees."
                : "An even share of first month's rent, deposit and fees. Put your name on a room in the split for an exact amount."}
          </p>

          {!mine ? (
            <p className="rounded-lg border border-dashed border-line p-3 text-sm text-muted">
              Enter your savings on the{" "}
              <Link href={`/groups/${listing.group_id}`} className="font-medium text-brand hover:underline">
                group page
              </Link>{" "}
              to see if you&rsquo;re on track.
            </p>
          ) : (
            <>
              <div
                className={`rounded-lg px-3 py-2.5 text-sm ${
                  mine.ready ? "bg-brand-light text-brand-dark" : "bg-amber-50 text-amber-900"
                }`}
              >
                <p className="font-semibold">
                  {mine.ready ? "✓ On track" : `Behind by ${money(mine.short, true)}`}
                </p>
                <p>
                  {listing.lease_start && listing.lease_start > today
                    ? `You'll have about ${money(mine.projected)} saved by ${shortDate(mine.byDate)}.`
                    : `You have ${money(mine.projected)} saved now.`}{" "}
                  {mine.coveredOn === today
                    ? "Your savings already cover it."
                    : mine.coveredOn
                      ? `At your current rate, you'll have enough by ${shortDate(mine.coveredOn)}.`
                      : "Add a monthly savings amount to see when you'll have enough."}
                </p>
              </div>
              {!listing.lease_start && (
                <p className="text-xs text-muted">
                  This listing has no lease start date, so only what you have saved today counts.
                </p>
              )}
            </>
          )}
        </Card>

        <Card className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">The group</h3>
          <ul className="flex flex-col gap-2">
            {statuses.map(({ member, status }) => (
              <li key={member.user_id} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {member.display_name}
                  {member.user_id === userId && <span className="text-muted"> (you)</span>}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS[status].className}`}>
                  {STATUS[status].label}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            Roommates see only these statuses, never anyone&rsquo;s savings amounts.
          </p>
        </Card>
      </div>
    </section>
  );
}
