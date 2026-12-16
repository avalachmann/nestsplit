import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import JoinForm from "./JoinForm";

export const metadata = { title: "Join a group · NestSplit" };

// Invite page. Signed-out visitors are sent to log in first (see proxy.ts),
// then come back here.
export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const supabase = await createClient();

  const { data: groupName } = await supabase.rpc("group_name_for_invite", { code });

  if (!groupName) {
    return (
      <div className="mx-auto w-full max-w-sm pt-10 text-center">
        <h1 className="mb-2 text-2xl font-bold">Invite not found</h1>
        <p className="mb-6 text-muted">
          This link may be mistyped, or the group was deleted. Ask your roommate for a new one.
        </p>
        <Link href="/groups" className="font-medium text-brand hover:underline">
          Go to my groups
        </Link>
      </div>
    );
  }

  // Already a member? Go straight to the group.
  const { data: existing } = await supabase
    .from("groups")
    .select("id")
    .eq("invite_code", code.toLowerCase())
    .maybeSingle();
  if (existing) redirect(`/groups/${existing.id}`);

  return (
    <div className="mx-auto w-full max-w-sm pt-4 sm:pt-10">
      <Card className="flex flex-col gap-4 text-center">
        <span
          aria-hidden
          className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-light text-xl font-bold text-brand-dark"
        >
          {String(groupName).charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="text-sm text-muted">You&rsquo;ve been invited to join</p>
          <h1 className="text-xl font-bold">{groupName}</h1>
        </div>
        <p className="text-sm text-muted">
          You&rsquo;ll be able to see and add listings, split rent and vote with the group.
        </p>
        <JoinForm code={code} />
      </Card>
    </div>
  );
}
