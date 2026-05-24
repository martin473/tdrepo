import { randomUUID } from "node:crypto";

import { getDb } from "@/lib/db";
import { localObjectExists, useLocalStorage } from "@/lib/local-storage";
import {
  computePartCount,
  createMultipartUpload,
  createPresignedPutUrl,
  listingFileKey,
  presignUploadPart,
  completeMultipartUpload,
} from "@/lib/r2";
import { getJson, setJson, delKey } from "@/lib/redis";
import {
  createListingFile,
  findListingForSeller,
  findListingFileById,
} from "@/modules/uploads/repository";
import {
  maxBytesForPrice,
  pendingUploadKey,
  type PendingUpload,
  type UploadCompleteInput,
  type UploadInitInput,
} from "@/modules/uploads/schemas";
import { validateFilename } from "@/modules/uploads/validate-zip";

export class UploadError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_FOUND" | "FORBIDDEN" | "VALIDATION" | "SIZE",
  ) {
    super(message);
    this.name = "UploadError";
  }
}

const MULTIPART_THRESHOLD = 10 * 1024 * 1024;

export async function initUpload(sellerId: string, input: UploadInitInput) {
  const filenameCheck = validateFilename(input.filename);
  if (!filenameCheck.ok) {
    throw new UploadError(filenameCheck.reason, "VALIDATION");
  }

  const db = getDb();
  const listing = await findListingForSeller(db, input.listingId, sellerId);
  if (!listing) {
    throw new UploadError("Listing not found", "NOT_FOUND");
  }

  const maxBytes = maxBytesForPrice(listing.priceCents);
  if (input.sizeBytes > maxBytes) {
    throw new UploadError("File exceeds size limit for this listing", "SIZE");
  }

  const fileId = randomUUID();
  const r2Key = listingFileKey(input.listingId, fileId, input.filename);

  await createListingFile(db, {
    id: fileId,
    listingId: input.listingId,
    r2Key,
    filename: input.filename,
    sizeBytes: input.sizeBytes,
    isPrimary: true,
  });

  const useMultipart = input.sizeBytes > MULTIPART_THRESHOLD;
  const pending: PendingUpload = {
    listingId: input.listingId,
    sellerId,
    r2Key,
    filename: input.filename,
    sizeBytes: input.sizeBytes,
    contentType: input.contentType,
    method: useMultipart ? "multipart" : "put",
  };

  if (useMultipart) {
    const { uploadId, partSize } = await createMultipartUpload(r2Key, input.contentType);
    pending.uploadId = uploadId;
    const partCount = computePartCount(input.sizeBytes);
    const presignedParts = await Promise.all(
      Array.from({ length: partCount }, (_, i) =>
        presignUploadPart(r2Key, uploadId, i + 1).then((url) => ({
          partNumber: i + 1,
          url,
        })),
      ),
    );
    await setJson(pendingUploadKey(fileId), pending, 60 * 60 * 24);
    return {
      fileId,
      key: r2Key,
      method: "multipart" as const,
      uploadId,
      partSize,
      presignedParts,
    };
  }

  if (useLocalStorage() && !useMultipart) {
    pending.method = "dev";
    await setJson(pendingUploadKey(fileId), pending, 60 * 60 * 24);
    return {
      fileId,
      key: r2Key,
      method: "dev" as const,
      url: `/api/uploads/body/${fileId}`,
    };
  }

  const url = await createPresignedPutUrl(r2Key, input.contentType);
  await setJson(pendingUploadKey(fileId), pending, 60 * 60 * 24);
  return {
    fileId,
    key: r2Key,
    method: "put" as const,
    url,
  };
}

export async function completeUpload(sellerId: string, input: UploadCompleteInput) {
  const pending = await getJson<PendingUpload>(pendingUploadKey(input.fileId));

  if (!pending || pending.sellerId !== sellerId) {
    const db = getDb();
    const file = await findListingFileById(db, input.fileId);
    if (!file) {
      throw new UploadError("Upload session not found", "NOT_FOUND");
    }
    const listing = await findListingForSeller(db, file.listingId, sellerId);
    if (!listing) {
      throw new UploadError("Forbidden", "FORBIDDEN");
    }
    if (useLocalStorage() && (await localObjectExists(file.r2Key))) {
      return file;
    }
    throw new UploadError("Upload session not found", "NOT_FOUND");
  }

  if (pending.method === "multipart") {
    if (!input.uploadId || !input.parts?.length) {
      throw new UploadError("Multipart completion requires parts", "VALIDATION");
    }
    await completeMultipartUpload(
      pending.r2Key,
      input.uploadId,
      input.parts.map((p) => ({ PartNumber: p.partNumber, ETag: p.etag })),
    );
  }

  await delKey(pendingUploadKey(input.fileId));

  const file = await findListingFileById(getDb(), input.fileId);
  if (!file) {
    throw new UploadError("File record not found", "NOT_FOUND");
  }

  return file;
}

export async function getUploadStatus(listingId: string, sellerId: string) {
  const db = getDb();
  const listing = await findListingForSeller(db, listingId, sellerId);
  if (!listing) {
    throw new UploadError("Listing not found", "NOT_FOUND");
  }
  const { listListingFiles } = await import("@/modules/uploads/repository");
  return listListingFiles(db, listingId);
}
