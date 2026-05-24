import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingCard } from "@/components/listings/listing-card";
import { getPublicProfile, getShopListings } from "@/modules/profiles/service";

type PageProps = {
  params: Promise<{ username: string }>;
};

export default async function ShopPage({ params }: PageProps) {
  const { username } = await params;
  const profile = await getPublicProfile(username);

  if (!profile) {
    notFound();
  }

  const listings = await getShopListings(username);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">@{profile.username}&apos;s shop</h1>
          {profile.name ? <p className="mt-1 text-zinc-400">{profile.name}</p> : null}
          <p className="mt-2 text-zinc-500">
            {listings.length} published {listings.length === 1 ? "listing" : "listings"}
          </p>
        </div>
        <Link href={`/u/${profile.username}`} className="text-sm text-zinc-400 underline">
          View profile
        </Link>
      </div>
      {listings.length === 0 ? (
        <p className="text-zinc-500">No published listings yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
