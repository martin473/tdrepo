import Link from "next/link";
import { notFound } from "next/navigation";

import {
  publishListingAction,
  unpublishListingAction,
  updateListingAction,
} from "@/app/(dashboard)/dashboard/listings/actions";
import { ListingForm } from "@/components/listings/listing-form";
import { ListingPreviewUpload } from "@/components/listings/listing-preview-upload";
import { ListingUpload } from "@/components/listings/listing-upload";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";
import { getCategories, getSellerListing } from "@/modules/listings/service";
import { canPublishPaidListing } from "@/modules/payments/connect.logic";
import { getSellerPayoutStatus } from "@/modules/payments/connect.service";
import { listListingFiles } from "@/modules/uploads/repository";
import { listListingPreviews } from "@/modules/previews/repository";
import { isVideoR2Key } from "@/modules/previews/schemas";
import { getDb } from "@/lib/db";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
};

export default async function EditListingPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { saved, error } = await searchParams;
  const session = await requireUser();

  let listing;
  try {
    listing = await getSellerListing(session.user.id, id);
  } catch {
    notFound();
  }

  const categories = await getCategories();
  const tagString = listing.listingTags.map((lt) => lt.tag.slug).join(", ");
  const files = await listListingFiles(getDb(), id);
  const previewRows = await listListingPreviews(getDb(), id);
  const payoutStatus = await getSellerPayoutStatus(session.user.id);
  const paidGate = canPublishPaidListing(listing.priceCents, payoutStatus);
  const needsConnect = !paidGate.ok && listing.status !== "published";

  const updateAction = updateListingAction.bind(null, id);
  const publishAction = publishListingAction.bind(null, id);
  const unpublishAction = unpublishListingAction.bind(null, id);
  const showPublish = listing.status !== "published";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Edit listing</h1>
        <span className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400">
          {listing.status}
        </span>
      </div>
      {saved ? <p className="text-sm text-green-400">Draft saved.</p> : null}
      {error ? (
        <p className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}
      {needsConnect ? (
        <p className="rounded-lg border border-amber-900/50 bg-amber-950/30 px-4 py-3 text-sm text-amber-200">
          {paidGate.message}{" "}
          <Link href="/dashboard/selling" className="underline">
            Connect Stripe
          </Link>
        </p>
      ) : null}
      <ListingForm
        categories={categories}
        action={updateAction}
        submitLabel="Save draft"
        publishAction={showPublish ? publishAction : undefined}
        publishDisabled={needsConnect}
        defaultValues={{
          title: listing.title,
          description: listing.description,
          priceDollars: listing.priceCents / 100,
          categoryId: listing.categoryId,
          tdVersion: listing.tdVersion,
          tags: tagString,
        }}
      />
      <ListingPreviewUpload
        listingId={id}
        initialPreviews={previewRows.map((p) => ({
          id: p.id,
          type: p.type,
          embedUrl: p.embedUrl,
          mediaUrl: p.r2Key ? `/api/previews/media/${p.id}` : null,
          isVideo: p.r2Key ? isVideoR2Key(p.r2Key) : false,
        }))}
      />
      <ListingUpload
        listingId={id}
        initialFiles={files.map((f) => ({
          id: f.id,
          filename: f.filename,
          sizeBytes: f.sizeBytes,
          scanStatus: f.scanStatus,
        }))}
      />
      <div className="flex gap-3 border-t border-zinc-800 pt-6">
        {listing.status === "published" ? (
          <form action={unpublishAction}>
            <Button type="submit" variant="outline">
              Unpublish
            </Button>
          </form>
        ) : null}
        <Link href="/dashboard/listings" className="text-sm text-zinc-400 underline">
          Back to list
        </Link>
      </div>
    </div>
  );
}
