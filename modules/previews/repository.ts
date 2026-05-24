import { and, asc, eq, inArray } from "drizzle-orm";

import { listingPreviews, listings } from "@/db/schema";
import type { Db } from "@/lib/db";
import { toPublicPreviewSummary, type PublicPreviewSummary } from "@/modules/previews/summary";

export async function listListingPreviews(db: Db, listingId: string) {
  return db.query.listingPreviews.findMany({
    where: eq(listingPreviews.listingId, listingId),
    orderBy: [asc(listingPreviews.sortOrder), asc(listingPreviews.createdAt)],
  });
}

export async function findListingPreviewById(db: Db, previewId: string) {
  return db.query.listingPreviews.findFirst({
    where: eq(listingPreviews.id, previewId),
  });
}

export async function createListingPreview(
  db: Db,
  data: {
    id: string;
    listingId: string;
    type: typeof listingPreviews.$inferSelect.type;
    r2Key?: string | null;
    embedUrl?: string | null;
    sortOrder?: number;
  },
) {
  const [preview] = await db
    .insert(listingPreviews)
    .values({
      id: data.id,
      listingId: data.listingId,
      type: data.type,
      r2Key: data.r2Key ?? null,
      embedUrl: data.embedUrl ?? null,
      sortOrder: data.sortOrder ?? 0,
    })
    .returning();
  return preview;
}

export async function deleteListingPreview(
  db: Db,
  previewId: string,
  listingId: string,
  sellerId: string,
) {
  const listing = await db.query.listings.findFirst({
    where: and(eq(listings.id, listingId), eq(listings.sellerId, sellerId)),
  });
  if (!listing) return false;

  const deleted = await db
    .delete(listingPreviews)
    .where(and(eq(listingPreviews.id, previewId), eq(listingPreviews.listingId, listingId)))
    .returning({ id: listingPreviews.id });
  return deleted.length > 0;
}

export async function loadFirstPreviewsForListings(
  db: Db,
  listingIds: string[],
): Promise<Map<string, PublicPreviewSummary>> {
  if (listingIds.length === 0) return new Map();

  const rows = await db
    .select({
      id: listingPreviews.id,
      listingId: listingPreviews.listingId,
      type: listingPreviews.type,
      embedUrl: listingPreviews.embedUrl,
      r2Key: listingPreviews.r2Key,
      sortOrder: listingPreviews.sortOrder,
      createdAt: listingPreviews.createdAt,
    })
    .from(listingPreviews)
    .where(inArray(listingPreviews.listingId, listingIds))
    .orderBy(asc(listingPreviews.sortOrder), asc(listingPreviews.createdAt));

  const map = new Map<string, PublicPreviewSummary>();
  for (const row of rows) {
    if (map.has(row.listingId)) continue;
    map.set(
      row.listingId,
      toPublicPreviewSummary({
        id: row.id,
        type: row.type,
        embedUrl: row.embedUrl,
        r2Key: row.r2Key,
      }),
    );
  }
  return map;
}

export async function countListingPreviews(db: Db, listingId: string) {
  const rows = await db
    .select({ id: listingPreviews.id })
    .from(listingPreviews)
    .where(eq(listingPreviews.listingId, listingId));
  return rows.length;
}
