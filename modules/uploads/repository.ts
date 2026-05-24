import { and, eq } from "drizzle-orm";

import { listingFiles, listings } from "@/db/schema";
import type { Db } from "@/lib/db";

export async function findListingForSeller(db: Db, listingId: string, sellerId: string) {
  return db.query.listings.findFirst({
    where: and(eq(listings.id, listingId), eq(listings.sellerId, sellerId)),
  });
}

export async function createListingFile(
  db: Db,
  data: {
    id: string;
    listingId: string;
    r2Key: string;
    filename: string;
    sizeBytes: number;
    isPrimary?: boolean;
  },
) {
  const [file] = await db
    .insert(listingFiles)
    .values({
      id: data.id,
      listingId: data.listingId,
      r2Key: data.r2Key,
      filename: data.filename,
      sizeBytes: data.sizeBytes,
      isPrimary: data.isPrimary ?? true,
      scanStatus: "pending",
    })
    .returning();
  return file;
}

export async function findListingFileById(db: Db, fileId: string) {
  return db.query.listingFiles.findFirst({
    where: eq(listingFiles.id, fileId),
    with: { listing: true },
  });
}

export async function updateListingFileScanStatus(
  db: Db,
  fileId: string,
  scanStatus: typeof listingFiles.$inferSelect.scanStatus,
) {
  const [file] = await db
    .update(listingFiles)
    .set({ scanStatus })
    .where(eq(listingFiles.id, fileId))
    .returning();
  return file ?? null;
}

export async function markListingPendingReview(db: Db, listingId: string) {
  await db
    .update(listings)
    .set({ status: "pending_review", updatedAt: new Date() })
    .where(eq(listings.id, listingId));
}

export async function getPrimaryFileForListing(db: Db, listingId: string) {
  return db.query.listingFiles.findFirst({
    where: and(eq(listingFiles.listingId, listingId), eq(listingFiles.isPrimary, true)),
  });
}

export async function listListingFiles(db: Db, listingId: string) {
  return db.query.listingFiles.findMany({
    where: eq(listingFiles.listingId, listingId),
    orderBy: (listingFiles, { desc }) => [desc(listingFiles.createdAt)],
  });
}
