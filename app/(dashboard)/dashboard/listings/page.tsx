import Link from "next/link";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";
import { getSellerListings } from "@/modules/listings/service";

export default async function SellerListingsPage() {
  const session = await requireUser();
  const listings = await getSellerListings(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My listings</h1>
        <Link href="/dashboard/listings/new">
          <Button>New listing</Button>
        </Link>
      </div>
      {listings.length === 0 ? (
        <p className="text-zinc-400">No listings yet. Create your first project.</p>
      ) : (
        <ul className="divide-y divide-zinc-800 rounded-md border border-zinc-800">
          {listings.map((listing) => (
            <li key={listing.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{listing.title}</p>
                <p className="text-sm text-zinc-400">
                  {listing.status} · ${(listing.priceCents / 100).toFixed(2)}
                </p>
              </div>
              <Link href={`/dashboard/listings/${listing.id}/edit`} className="text-sm underline">
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
