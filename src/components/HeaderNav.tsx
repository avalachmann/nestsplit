import Link from "next/link";
import { logOut } from "@/app/auth/actions";
import { supabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";

// Right side of the header: login links when signed out, groups and logout when signed in.
export default async function HeaderNav() {
  const user = supabaseConfigured ? await getUser() : null;

  if (!user) {
    return (
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/login" className="rounded-lg px-3 py-2 font-medium hover:bg-black/5">
          Log in
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-brand px-3 py-2 font-medium text-white hover:bg-brand-dark"
        >
          Sign up
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-2 text-sm">
      <Link href="/groups" className="rounded-lg px-3 py-2 font-medium hover:bg-black/5">
        My groups
      </Link>
      <form action={logOut}>
        <button
          type="submit"
          className="rounded-lg border border-line px-3 py-2 font-medium hover:border-brand"
        >
          Log out
        </button>
      </form>
    </nav>
  );
}
