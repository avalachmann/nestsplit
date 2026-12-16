import Link from "next/link";
import { notFound } from "next/navigation";
import { monthlyTotal } from "@/components/ListingCard";
import { getGroup, getListings, type Listing } from "@/lib/data";
import { miles, money, shortDate } from "@/lib/format";
import { perPersonSummary, SPLIT_METHODS } from "@/lib/split";

export const metadata = { title: "Compare listings · NestSplit" };

const SORTS = {
  cost: "Cost per person",
  distance: "Distance",
  votes: "Votes",
} as const;
type SortKey = keyof typeof SORTS;

type Row = {
  l: Listing;
  perPerson: ReturnType<typeof perPersonSummary>;
  moveIn: number;
  up: number;
  down: number;
  score: number;
};

export default async function ComparePage({ params, searchParams }: PageProps<"/groups/[id]/compare">) {
  const { id } = await params;
  const sortParam = (await searchParams).sort;
  const sort: SortKey = sortParam === "distance" || sortParam === "votes" ? sortParam : "cost";

  const [groupResult, listings] = await Promise.all([getGroup(id), getListings(id)]);
  if (!groupResult) notFound();

  const rows: Row[] = listings.map((l) => {
    const perPerson = perPersonSummary(l, l.rooms);
    const up = l.votes.filter((v) => v.value === 1).length;
    const down = l.votes.filter((v) => v.value === -1).length;
    return {
      l,
      perPerson,
      moveIn: (l.rent + l.deposit + l.fees) / perPerson.people,
      up,
      down,
      score: up - down,
    };
  });

  const byCost = (a: Row, b: Row) => a.perPerson.average - b.perPerson.average;
  const byDistance = (a: Row, b: Row) =>
    (a.l.distance_miles ?? Infinity) - (b.l.distance_miles ?? Infinity);
  rows.sort(
    sort === "distance"
      ? (a, b) => byDistance(a, b) || byCost(a, b)
      : sort === "votes"
        ? (a, b) => b.score - a.score || b.up - a.up || byCost(a, b)
        : (a, b) => byCost(a, b) || byDistance(a, b),
  );

  // Highlight the best listing on each measure.
  const cheapest = rows.length ? Math.min(...rows.map((r) => r.perPerson.average)) : null;
  const closestValues = rows.map((r) => r.l.distance_miles).filter((d): d is number => d !== null);
  const closest = closestValues.length ? Math.min(...closestValues) : null;
  const topScore = rows.length ? Math.max(...rows.map((r) => r.score)) : null;

  const badges = (r: Row) => {
    const out: { text: string; className: string }[] = [];
    if (rows.length > 1 && r.perPerson.average === cheapest)
      out.push({ text: "Lowest cost", className: "bg-brand-light text-brand-dark" });
    if (rows.length > 1 && closest !== null && r.l.distance_miles === closest)
      out.push({ text: "Closest", className: "bg-sky-100 text-sky-800" });
    if (rows.length > 1 && topScore !== null && topScore > 0 && r.score === topScore)
      out.push({ text: "Group favorite", className: "bg-accent/15 text-[#b4472f]" });
    return out;
  };

  const perPersonText = (r: Row) =>
    r.perPerson.min === r.perPerson.max
      ? money(r.perPerson.max)
      : `${money(r.perPerson.min)}–${money(r.perPerson.max)}`;
  const splitText = (r: Row) =>
    r.perPerson.basis === "split"
      ? `${SPLIT_METHODS.find((m) => m.value === r.l.split_method)?.label} split, ${r.perPerson.people} people`
      : `Even split, ${r.l.bedrooms} bedrooms`;
  const href = (r: Row) => `/groups/${id}/listings/${r.l.id}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/groups/${id}`} className="text-sm text-muted hover:text-brand">
          ← {groupResult.group.name}
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Compare listings</h1>
        <p className="text-muted">
          Every place your group is considering, side by side. Costs are per person per month.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
          <p className="font-medium text-foreground">Nothing to compare yet</p>
          <p className="text-sm">
            <Link href={`/groups/${id}/listings/new`} className="text-brand hover:underline">
              Add a listing
            </Link>{" "}
            to get started.
          </p>
        </div>
      ) : (
        <>
          <nav aria-label="Sort listings" className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Sort by</span>
            {(Object.keys(SORTS) as SortKey[]).map((key) => (
              <Link
                key={key}
                href={key === "cost" ? `/groups/${id}/compare` : `/groups/${id}/compare?sort=${key}`}
                aria-current={sort === key ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 font-medium ${
                  sort === key
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-white hover:border-brand"
                }`}
              >
                {SORTS[key]}
              </Link>
            ))}
          </nav>

          {/* Phones: stacked cards */}
          <ol className="flex flex-col gap-3 md:hidden">
            {rows.map((r, i) => (
              <li key={r.l.id}>
                <Link
                  href={href(r)}
                  className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 hover:border-brand"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/5 text-sm font-semibold">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{r.l.title}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {badges(r).map((b) => (
                          <span key={b.text} className={`rounded-full px-2 py-0.5 text-xs font-medium ${b.className}`}>
                            {b.text}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{perPersonText(r)}</p>
                      <p className="text-xs text-muted">/person</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-muted">Distance</dt>
                      <dd className="font-medium">
                        {r.l.distance_miles === null ? "Unknown" : `${r.l.distance_miles.toFixed(1)} mi`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Move-in</dt>
                      <dd className="font-medium">{money(r.moveIn)}/person</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Votes</dt>
                      <dd className="font-medium">
                        👍 {r.up} · 👎 {r.down}
                      </dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ol>

          {/* Wider screens: table */}
          <div className="hidden overflow-x-auto rounded-xl border border-line bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-black/[0.02] text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Listing</th>
                  <th className="px-4 py-3 font-medium">Per person</th>
                  <th className="px-4 py-3 font-medium">Monthly total</th>
                  <th className="px-4 py-3 font-medium">Move-in /person</th>
                  <th className="px-4 py-3 font-medium">Distance</th>
                  <th className="px-4 py-3 font-medium">Size</th>
                  <th className="px-4 py-3 font-medium">Lease start</th>
                  <th className="px-4 py-3 font-medium">Votes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r, i) => (
                  <tr key={r.l.id} className="align-top hover:bg-black/[0.02]">
                    <td className="px-4 py-3 font-semibold text-muted">{i + 1}</td>
                    <td className="px-4 py-3">
                      <Link href={href(r)} className="font-semibold hover:text-brand">
                        {r.l.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {badges(r).map((b) => (
                          <span key={b.text} className={`rounded-full px-2 py-0.5 text-xs font-medium ${b.className}`}>
                            {b.text}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-base font-bold">{perPersonText(r)}</p>
                      <p className="text-xs text-muted">{splitText(r)}</p>
                    </td>
                    <td className="px-4 py-3">{money(monthlyTotal(r.l))}</td>
                    <td className="px-4 py-3">{money(r.moveIn)}</td>
                    <td className="px-4 py-3">
                      {r.l.distance_miles === null ? (
                        <span className="text-muted">Unknown</span>
                      ) : (
                        miles(r.l.distance_miles).replace(" to campus", "")
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.l.bedrooms} bd · {r.l.bathrooms} ba
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.l.lease_start ? shortDate(r.l.lease_start) : <span className="text-muted">—</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      👍 {r.up} · 👎 {r.down}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted">
            Per person uses each listing&rsquo;s saved rent split, or an even split across bedrooms
            if no rooms are set up. Move-in is first month&rsquo;s rent plus deposit and fees,
            averaged per person. Distance is a straight line to the WSU CUB.
          </p>
        </>
      )}
    </div>
  );
}
