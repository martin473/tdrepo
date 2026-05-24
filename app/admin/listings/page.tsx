import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { forceUnpublishListingAction } from "@/app/admin/actions";
import { listings, users } from "@/db/schema";
import { getDb } from "@/lib/db";

export default async function AdminListingsPage() {
  const rows = await getDb()
    .select({
      id: listings.id,
      title: listings.title,
      priceCents: listings.priceCents,
      createdAt: listings.createdAt,
      sellerUsername: users.username,
    })
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .where(eq(listings.status, "published"))
    .orderBy(desc(listings.createdAt));

  return (
    <div>
      <h1 className="text-3xl font-bold">Published listings</h1>
      <p className="mt-2 text-zinc-400">{rows.length} active listings</p>
      {rows.length === 0 ? (
        <p className="mt-8 text-zinc-500">No published listings.</p>
      ) : (
        <ul className="mt-8 divide-y divide-zinc-800 rounded-lg border border-zinc-800">
          {rows.map((listing) => (
            <li
              key={listing.id}
              className="flex flex-wrap items-center justify-between gap-4 px-4 py-4"
            >
              <div>
                <Link
                  href={`/listings/${listing.id}`}
                  className="font-medium hover:text-zinc-100"
                >
                  {listing.title}
                </Link>
                <p className="mt-1 text-sm text-zinc-500">
                  @{listing.sellerUsername} · ${(listing.priceCents / 100).toFixed(2)}
                </p>
              </div>
              <form action={forceUnpublishListingAction.bind(null, listing.id)}>
                <button
                  type="submit"
                  className="rounded border border-red-900 px-3 py-1.5 text-sm text-red-300 hover:border-red-700 hover:bg-red-950"
                >
                  Force unpublish
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
