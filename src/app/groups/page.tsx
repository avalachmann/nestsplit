import { getUser } from "@/lib/supabase/server";
import { Card } from "@/components/ui";

export const metadata = { title: "Your groups · NestSplit" };

// Placeholder until Step 3 adds groups and invites.
export default async function GroupsPage() {
  const user = await getUser();
  const name = (user?.user_metadata?.display_name as string | undefined) ?? user?.email;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Hi, {name}</h1>
      <Card>
        <p className="text-muted">
          You&rsquo;re signed in. Your roommate groups will show up here.
        </p>
      </Card>
    </div>
  );
}
