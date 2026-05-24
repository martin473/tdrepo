import { getDb } from "@/lib/db";
import { listingHasCleanPrimaryFile } from "@/modules/uploads/process";
import { canPublishPaidListing } from "@/modules/payments/connect.logic";
import { getSellerPayoutStatus } from "@/modules/payments/connect.service";
import {
  buildListingSlug,
  createListing,
  ensureUniqueListingSlug,
  findListingById,
  listCategories,
  listSellerListings,
  updateListing,
  upsertListingTags,
  refreshListingSearchVector,
} from "@/modules/listings/repository";
import {
  listingDraftSchema,
  listingPublishSchema,
  type ListingDraftInput,
} from "@/modules/listings/schemas";

export class ListingError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_FOUND" | "VALIDATION" | "FORBIDDEN",
  ) {
    super(message);
    this.name = "ListingError";
  }
}

async function enforcePaidListingGate(sellerId: string, priceCents: number) {
  const payoutStatus = await getSellerPayoutStatus(sellerId);
  const gate = canPublishPaidListing(priceCents, payoutStatus);
  if (!gate.ok) {
    throw new ListingError(gate.message, "VALIDATION");
  }
}

export async function getSellerListings(sellerId: string) {
  return listSellerListings(getDb(), sellerId);
}

export async function getCategories() {
  return listCategories(getDb());
}

export async function getSellerListing(sellerId: string, listingId: string) {
  const listing = await findListingById(getDb(), listingId, sellerId);
  if (!listing) {
    throw new ListingError("Listing not found", "NOT_FOUND");
  }
  return listing;
}

export async function createDraftListing(sellerId: string, input: ListingDraftInput) {
  const parsed = listingDraftSchema.parse(input);
  await enforcePaidListingGate(sellerId, parsed.priceCents);
  const db = getDb();
  const slug = await ensureUniqueListingSlug(db, sellerId, buildListingSlug(parsed.title));

  const listing = await createListing(db, sellerId, {
    title: parsed.title,
    slug,
    description: parsed.description,
    priceCents: parsed.priceCents,
    categoryId: parsed.categoryId,
    tdVersion: parsed.tdVersion,
  });

  if (parsed.tags.length > 0) {
    await upsertListingTags(db, listing.id, parsed.tags);
  }
  await refreshListingSearchVector(db, listing.id);

  return listing;
}

export async function updateDraftListing(
  sellerId: string,
  listingId: string,
  input: ListingDraftInput,
) {
  const parsed = listingDraftSchema.parse(input);
  await enforcePaidListingGate(sellerId, parsed.priceCents);
  const db = getDb();

  const updated = await updateListing(db, listingId, sellerId, {
    title: parsed.title,
    slug: await ensureUniqueListingSlug(
      db,
      sellerId,
      buildListingSlug(parsed.title),
      listingId,
    ),
    description: parsed.description,
    priceCents: parsed.priceCents,
    categoryId: parsed.categoryId ?? null,
    tdVersion: parsed.tdVersion ?? null,
  });

  if (!updated) {
    throw new ListingError("Listing not found", "NOT_FOUND");
  }

  await upsertListingTags(db, listingId, parsed.tags);
  await refreshListingSearchVector(db, listingId);
  return updated;
}

export async function publishListing(sellerId: string, listingId: string) {
  const listing = await getSellerListing(sellerId, listingId);
  const tagSlugs = listing.listingTags.map((lt) => lt.tag.slug);

  const parsed = listingPublishSchema.safeParse({
    title: listing.title,
    description: listing.description,
    priceCents: listing.priceCents,
    categoryId: listing.categoryId,
    tdVersion: listing.tdVersion,
    tags: tagSlugs,
  });

  if (!parsed.success) {
    throw new ListingError(parsed.error.errors[0]?.message ?? "Cannot publish", "VALIDATION");
  }

  await enforcePaidListingGate(sellerId, listing.priceCents);

  const hasFile = await listingHasCleanPrimaryFile(listingId);
  if (!hasFile) {
    throw new ListingError(
      "Upload a project file and wait for scan to complete before publishing",
      "VALIDATION",
    );
  }

  const db = getDb();
  const updated = await updateListing(db, listingId, sellerId, {
    status: "published",
    visibility: "published",
  });

  if (!updated) {
    throw new ListingError("Listing not found", "NOT_FOUND");
  }

  await refreshListingSearchVector(db, listingId);
  return updated;
}

export async function unpublishListing(sellerId: string, listingId: string) {
  const db = getDb();
  const updated = await updateListing(db, listingId, sellerId, {
    status: "unpublished",
    visibility: "draft",
  });

  if (!updated) {
    throw new ListingError("Listing not found", "NOT_FOUND");
  }

  return updated;
}
