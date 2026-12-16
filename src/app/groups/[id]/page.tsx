import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { getGroup } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";
import { DangerButton, InviteLink, RenameGroupForm } from "./GroupControls";

export default async function GroupPage({ params }: PageProps<"/groups/[id]">) {
  const { id } = await params;
  const [user, result] = await Promise.all([getUser(), getGroup(id)]);
  if (!result) notFound();

  const { group, members } = result;
  const isOwner = group.created_by === user?.id;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/groups" className="text-sm text-muted hover:text-brand">
          ← All groups
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{group.name}</h1>
        <p className="text-muted">
          {members.length} {members.length === 1 ? "member" : "members"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Listings</h2>
          <div className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
            <p className="font-medium text-foreground">No listings yet</p>
            <p className="text-sm">Saved apartments will show up here.</p>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-1 font-semibold">Invite roommates</h2>
            <p className="mb-3 text-sm text-muted">
              Send this link. Anyone who opens it can join after signing in.
            </p>
            <InviteLink code={group.invite_code} />
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Members</h2>
            <ul className="flex flex-col gap-2">
              {members.map((m) => (
                <li key={m.user_id} className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/15 text-sm font-semibold text-accent"
                  >
                    {m.display_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-sm">
                    {m.display_name}
                    {m.user_id === user?.id && <span className="text-muted"> (you)</span>}
                    {m.user_id === group.created_by && (
                      <span className="text-muted"> · owner</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="font-semibold">Group settings</h2>
            {isOwner && <RenameGroupForm id={group.id} name={group.name} />}
            <div className="flex flex-wrap gap-2">
              {isOwner ? (
                <DangerButton id={group.id} kind="delete" groupName={group.name} />
              ) : (
                <DangerButton id={group.id} kind="leave" groupName={group.name} />
              )}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
