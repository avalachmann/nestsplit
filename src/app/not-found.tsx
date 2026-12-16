import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-sm pt-10 text-center">
      <h1 className="mb-2 text-2xl font-bold">Page not found</h1>
      <p className="mb-6 text-muted">
        This page doesn&rsquo;t exist, or it belongs to a group you&rsquo;re not in.
      </p>
      <Link href="/groups" className="font-medium text-brand hover:underline">
        Go to my groups
      </Link>
    </div>
  );
}
