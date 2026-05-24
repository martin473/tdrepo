import Link from "next/link";

import { BrowseFilters } from "@/components/browse/browse-filters";
import { ListingCard } from "@/components/listings/listing-card";
import { parseBrowseSearchParams } from "@/modules/search/schemas";
import { browseListings } from "@/modules/search/service";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BrowsePage({ searchParams }: PageProps) {
  const raw = await searchParams;
  const params = parseBrowseSearchParams(raw);
  const listings = await browseListings(params);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Browse</h1>
          <p className="mt-2 text-zinc-400">
            {listings.length} {listings.length === 1 ? "listing" : "listings"}
          </p>
        </div>
        <Link href="/" className="text-sm text-zinc-400 underline">
          Home
        </Link>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <BrowseFilters params={params} />
        {listings.length === 0 ? (
          <p className="text-zinc-500">No listings match your filters.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
