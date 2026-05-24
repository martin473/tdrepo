"use server";

import { redirect } from "next/navigation";

import { getInfrastructureErrorMessage } from "@/lib/infrastructure";
import { requireUser } from "@/lib/session";
import {
  createDraftListing,
  ListingError,
  publishListing,
  unpublishListing,
  updateDraftListing,
} from "@/modules/listings/service";

function parseListingForm(formData: FormData) {
  const tagsRaw = String(formData.get("tags") ?? "");
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const priceDollars = Number(formData.get("priceDollars") ?? 0);
  const categoryId = String(formData.get("categoryId") ?? "");

  return {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    priceCents: Math.round(priceDollars * 100),
    categoryId: categoryId || null,
    tdVersion: String(formData.get("tdVersion") ?? "") || null,
    tags,
  };
}

export async function createListingAction(formData: FormData) {
  const session = await requireUser();
  try {
    const listing = await createDraftListing(session.user.id, parseListingForm(formData));
    redirect(`/dashboard/listings/${listing.id}/edit`);
  } catch (error) {
    if (error instanceof ListingError) {
      redirect(`/dashboard/listings/new?error=${encodeURIComponent(error.message)}`);
    }
    const infra = getInfrastructureErrorMessage(error);
    if (infra) {
      redirect(`/dashboard/listings/new?error=${encodeURIComponent(infra)}`);
    }
    const message = error instanceof Error ? error.message : "Could not create listing";
    if (message.includes("listings_seller_slug_idx") || message.includes("duplicate key")) {
      redirect(
        `/dashboard/listings/new?error=${encodeURIComponent("You already have a listing with this title. Try a different title.")}`,
      );
    }
    throw error;
  }
}

export async function updateListingAction(listingId: string, formData: FormData) {
  const session = await requireUser();
  try {
    await updateDraftListing(session.user.id, listingId, parseListingForm(formData));
    redirect(`/dashboard/listings/${listingId}/edit?saved=1`);
  } catch (error) {
    if (error instanceof ListingError) {
      redirect(`/dashboard/listings/${listingId}/edit?error=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
}

export async function publishListingAction(listingId: string, formData: FormData) {
  const session = await requireUser();
  try {
    await updateDraftListing(session.user.id, listingId, parseListingForm(formData));
    await publishListing(session.user.id, listingId);
    redirect(`/dashboard/listings?published=1`);
  } catch (error) {
    if (error instanceof ListingError) {
      redirect(`/dashboard/listings/${listingId}/edit?error=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
}

export async function unpublishListingAction(listingId: string) {
  const session = await requireUser();
  await unpublishListing(session.user.id, listingId);
  redirect(`/dashboard/listings/${listingId}/edit`);
}
