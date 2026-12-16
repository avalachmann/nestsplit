import Link from "next/link";
import { notFound } from "next/navigation";
import { getListing } from "@/lib/data";
import ListingForm from "../../ListingForm";

export const metadata = { title: "Edit listing · NestSplit" };

export default async function EditListingPage({
  params,
}: PageProps<"/groups/[id]/listings/[listingId]/edit">) {
  const { id, listingId } = await params;
  const listing = await getListing(listingId);
  if (!listing || listing.group_id !== id) notFound();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Link
          href={`/groups/${id}/listings/${listingId}`}
          className="text-sm text-muted hover:text-brand"
        >
          ← {listing.title}
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Edit listing</h1>
      </div>
      <ListingForm groupId={id} listing={listing} />
    </div>
  );
}
