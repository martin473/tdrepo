import Link from "next/link";

import { ListingCardPreview } from "@/components/listings/listing-card-preview";
import type { PublicListingRow } from "@/modules/search/query";

function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function ListingCard({ listing }: { listing: PublicListingRow }) {
  const excerpt =
    listing.description.length > 120
      ? `${listing.description.slice(0, 120)}…`
      : listing.description;

  return (
    <article className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 transition hover:border-zinc-600">
      {listing.preview ? (
        listing.preview.isVideo ? (
          <ListingCardPreview title={listing.title} preview={listing.preview} />
        ) : listing.preview.thumbnailUrl ? (
          <Link href={`/listings/${listing.id}`} className="block aspect-video overflow-hidden bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={listing.preview.thumbnailUrl}
              alt=""
              className="h-full w-full object-contain"
            />
          </Link>
        ) : null
      ) : (
        <Link
          href={`/listings/${listing.id}`}
          className="flex aspect-video items-center justify-center bg-zinc-900 text-sm text-zinc-600"
        >
          No preview
        </Link>
      )}
      <Link href={`/listings/${listing.id}`} className="block p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold leading-snug">{listing.title}</h2>
          <span className="shrink-0 text-sm font-medium text-zinc-100">
            {formatPrice(listing.priceCents)}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-zinc-400">{excerpt || "No description"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>@{listing.seller.username}</span>
          {listing.category ? (
            <span className="rounded-full border border-zinc-800 px-2 py-0.5">
              {listing.category.name}
            </span>
          ) : null}
          {listing.tags.slice(0, 3).map((tag) => (
            <span key={tag.slug} className="rounded-full bg-zinc-900 px-2 py-0.5">
              #{tag.slug}
            </span>
          ))}
        </div>
      </Link>
    </article>
  );
}
