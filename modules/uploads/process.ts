import { getDb } from "@/lib/db";
import { getObjectBuffer } from "@/lib/r2";
import {
  findListingFileById,
  markListingPendingReview,
  updateListingFileScanStatus,
} from "@/modules/uploads/repository";
import { scanBufferWithClamAV } from "@/modules/uploads/scan";
import {
  isPrimaryFilename,
  isZipFilename,
  validateZipBuffer,
} from "@/modules/uploads/validate-zip";

const REPROCESSABLE_STATUSES = new Set(["pending", "failed"]);

export async function processUploadFile(fileId: string): Promise<void> {
  const db = getDb();
  const file = await findListingFileById(db, fileId);
  if (!file) return;
  if (!REPROCESSABLE_STATUSES.has(file.scanStatus)) return;

  await updateListingFileScanStatus(db, fileId, "scanning");

  try {
    const buffer = await getObjectBuffer(file.r2Key);

    if (isZipFilename(file.filename)) {
      const zipResult = await validateZipBuffer(buffer);
      if (!zipResult.ok) {
        await updateListingFileScanStatus(db, fileId, "failed");
        await markListingPendingReview(db, file.listingId);
        return;
      }
    } else if (!isPrimaryFilename(file.filename)) {
      await updateListingFileScanStatus(db, fileId, "failed");
      await markListingPendingReview(db, file.listingId);
      return;
    }

    const av = await scanBufferWithClamAV(buffer);
    if (av === "infected") {
      await updateListingFileScanStatus(db, fileId, "infected");
      await markListingPendingReview(db, file.listingId);
      return;
    }

    await updateListingFileScanStatus(db, fileId, "clean");
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[processUploadFile]", fileId, error);
    }
    await updateListingFileScanStatus(db, fileId, "failed");
    await markListingPendingReview(db, file.listingId);
  }
}

export async function reprocessUploadFile(fileId: string): Promise<void> {
  const db = getDb();
  const file = await findListingFileById(db, fileId);
  if (!file) return;
  if (!REPROCESSABLE_STATUSES.has(file.scanStatus)) return;
  await processUploadFile(fileId);
}

export async function listingHasCleanPrimaryFile(listingId: string): Promise<boolean> {
  const db = getDb();
  const { getPrimaryFileForListing } = await import("@/modules/uploads/repository");
  const file = await getPrimaryFileForListing(db, listingId);
  return file?.scanStatus === "clean";
}
