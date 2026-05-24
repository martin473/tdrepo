import Link from "next/link";
import { notFound } from "next/navigation";

import { addToCartAndRedirectAction, freeDownloadAction } from "@/app/(commerce)/actions";
import { auth } from "@/auth";
import { ListingDescription } from "@/components/listings/listing-description";
import { ListingPreviewGallery } from "@/components/listings/listing-preview-gallery";
import { Button } from "@/components/ui/button";
import { buyerHasListingAccess } from "@/modules/downloads/grant.service";
import { getPublicListing } from "@/modules/search/service";
import { getPublishedListingPreviews } from "@/modules/previews/service";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cartError?: string }>;
};

function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default async function ListingDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { cartError } = await searchParams;
  const session = await auth();
  const listing = await getPublicListing(id);
  const previews = listing ? await getPublishedListingPreviews(id) : [];

  if (!listing) {
    notFound();
  }

  const isOwnListing = session?.user?.id === listing.sellerId;
  const hasAccess =
    session?.user?.id && !isOwnListing
      ? await buyerHasListingAccess(session.user.id, listing.id)
      : false;

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/browse" className="text-sm text-zinc-400 underline">
        ← Back to browse
      </Link>
      <header className="mt-6 space-y-3">
        <h1 className="text-3xl font-bold">{listing.title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400">
          <span className="text-xl font-semibold text-zinc-100">
            {formatPrice(listing.priceCents)}
          </span>
          <span>by @{listing.seller.username}</span>
          {listing.category ? <span>{listing.category.name}</span> : null}
          {listing.tdVersion ? <span>TD {listing.tdVersion}</span> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {listing.tags.map((tag) => (
            <Link
              key={tag.slug}
              href={`/tags/${tag.slug}`}
              className="rounded-full bg-zinc-900 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              #{tag.slug}
            </Link>
          ))}
        </div>
      </header>
      <ListingPreviewGallery
        previews={previews.map((p) => ({
          id: p.id,
          type: p.type,
          embedUrl: p.embedUrl,
          r2Key: p.r2Key,
        }))}
      />
      <section className="mt-8 border-t border-zinc-800 pt-8">
        <ListingDescription markdown={listing.description} />
      </section>
      {"systemRequirements" in listing && listing.systemRequirements ? (
        <section className="mt-8 rounded-lg border border-zinc-800 p-4 text-sm text-zinc-400">
          <h2 className="font-semibold text-zinc-200">System requirements</h2>
          {listing.systemRequirements.os?.length ? (
            <p className="mt-2">OS: {listing.systemRequirements.os.join(", ")}</p>
          ) : null}
          {listing.systemRequirements.ramMinGb ? (
            <p>RAM: {listing.systemRequirements.ramMinGb} GB min</p>
          ) : null}
        </section>
      ) : null}
      <div className="mt-10 space-y-3">
        {cartError ? <p className="text-sm text-red-400">{cartError}</p> : null}
        {isOwnListing ? (
          <p className="text-sm text-zinc-500">This is your listing.</p>
        ) : hasAccess ? (
          <Link
            href={`/library`}
            className="inline-block rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900"
          >
            Download from library
          </Link>
        ) : listing.priceCents === 0 ? (
          session?.user ? (
            <form action={freeDownloadAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <Button type="submit">Download free</Button>
            </form>
          ) : (
            <Link href="/login" className="text-sm underline text-zinc-400">
              Sign in to download
            </Link>
          )
        ) : (
          <form action={addToCartAndRedirectAction}>
            <input type="hidden" name="listingId" value={listing.id} />
            <Button type="submit">Add to cart</Button>
          </form>
        )}
      </div>
    </div>
  );
}
