import { getDb } from "@/lib/db";
import {
  getPublishedListingById,
  searchPublishedListings,
} from "@/modules/search/query";
import type { BrowseParams } from "@/modules/search/schemas";

export async function browseListings(params: BrowseParams) {
  return searchPublishedListings(getDb(), params);
}

export async function getPublicListing(id: string) {
  return getPublishedListingById(getDb(), id);
}
