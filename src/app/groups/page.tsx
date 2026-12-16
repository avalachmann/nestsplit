import Link from "next/link";
import { Card } from "@/components/ui";
import { getMyGroups } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";
import CreateGroupForm from "./CreateGroupForm";

export const metadata = { title: "Your groups · NestSplit" };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function GroupsPage() {
  const [user, groups] = await Promise.all([getUser(), getMyGroups()]);
  const name = (user?.user_metadata?.display_name as string | undefined) ?? "there";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Hi, {name}</h1>
        <p className="text-muted">Pick a group to see its listings, or start a new one.</p>
      </div>

      <Card>
        <CreateGroupForm />
      </Card>

      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
          <p className="font-medium text-foreground">No groups yet</p>
          <p className="text-sm">
            Create one above, or ask a roommate for their group&rsquo;s invite link.
          </p>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/groups/${g.id}`}
              className="group rounded-xl border border-line bg-white p-5 transition hover:border-brand hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold group-hover:text-brand">{g.name}</h2>
                {g.created_by === user?.id && (
                  <span className="shrink-0 rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand-dark">
                    Owner
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">
                {plural(g.memberCount, "member")} · {plural(g.listingCount, "listing")}
              </p>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
