import Link from "next/link";
import { notFound } from "next/navigation";
import { getGroup } from "@/lib/data";
import ListingForm from "../ListingForm";

export const metadata = { title: "Add a listing · NestSplit" };

export default async function NewListingPage({ params }: PageProps<"/groups/[id]/listings/new">) {
  const { id } = await params;
  const result = await getGroup(id);
  if (!result) notFound();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Link href={`/groups/${id}`} className="text-sm text-muted hover:text-brand">
          ← {result.group.name}
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Add a listing</h1>
        <p className="text-muted">Save a place your group is considering.</p>
      </div>
      <ListingForm groupId={id} />
    </div>
  );
}
