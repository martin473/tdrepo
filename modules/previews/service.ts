import { randomUUID } from "node:crypto";

import { getDb } from "@/lib/db";
import { useLocalStorage } from "@/lib/local-storage";
import { createPresignedPutUrl } from "@/lib/r2";
import { delKey, getJson, setJson } from "@/lib/redis";
import { findListingForSeller } from "@/modules/uploads/repository";
import {
  countListingPreviews,
  createListingPreview,
  deleteListingPreview,
  findListingPreviewById,
  listListingPreviews,
} from "@/modules/previews/repository";
import {
  normalizeEmbedUrl,
  pendingPreviewKey,
  PREVIEW_MAX_BYTES,
  type PendingPreview,
  type PreviewCompleteInput,
  type PreviewEmbedInput,
  type PreviewInitInput,
  validatePreviewFilename,
} from "@/modules/previews/schemas";

export class PreviewError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_FOUND" | "FORBIDDEN" | "VALIDATION" | "SIZE",
  ) {
    super(message);
    this.name = "PreviewError";
  }
}

const MAX_PREVIEWS = 12;

export function previewMediaKey(listingId: string, previewId: string, filename: string): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `previews/${listingId}/${previewId}/${safe}`;
}

export async function initPreviewUpload(sellerId: string, input: PreviewInitInput) {
  const filenameCheck = validatePreviewFilename(input.filename);
  if (!filenameCheck.ok) {
    throw new PreviewError(filenameCheck.reason, "VALIDATION");
  }

  if (input.sizeBytes > PREVIEW_MAX_BYTES) {
    throw new PreviewError("Preview file exceeds 100 MB limit", "SIZE");
  }

  const db = getDb();
  const listing = await findListingForSeller(db, input.listingId, sellerId);
  if (!listing) {
    throw new PreviewError("Listing not found", "NOT_FOUND");
  }

  const count = await countListingPreviews(db, input.listingId);
  if (count >= MAX_PREVIEWS) {
    throw new PreviewError(`Maximum ${MAX_PREVIEWS} previews per listing`, "VALIDATION");
  }

  const previewId = randomUUID();
  const r2Key = previewMediaKey(input.listingId, previewId, input.filename);

  await createListingPreview(db, {
    id: previewId,
    listingId: input.listingId,
    type: "image",
    r2Key,
    sortOrder: count,
  });

  const pending: PendingPreview = {
    listingId: input.listingId,
    sellerId,
    r2Key,
    filename: input.filename,
    sizeBytes: input.sizeBytes,
    contentType: input.contentType,
    mediaKind: filenameCheck.mediaKind,
  };

  if (useLocalStorage()) {
    await setJson(pendingPreviewKey(previewId), pending, 60 * 60 * 24);
    return {
      previewId,
      method: "dev" as const,
      url: `/api/previews/body/${previewId}`,
    };
  }

  const url = await createPresignedPutUrl(r2Key, input.contentType);
  await setJson(pendingPreviewKey(previewId), pending, 60 * 60 * 24);
  return {
    previewId,
    method: "put" as const,
    url,
  };
}

export async function completePreviewUpload(sellerId: string, input: PreviewCompleteInput) {
  const pending = await getJson<PendingPreview>(pendingPreviewKey(input.previewId));

  if (!pending || pending.sellerId !== sellerId) {
    const db = getDb();
    const preview = await findListingPreviewById(db, input.previewId);
    if (!preview?.r2Key) {
      throw new PreviewError("Upload session not found", "NOT_FOUND");
    }
    const listing = await findListingForSeller(db, preview.listingId, sellerId);
    if (!listing) {
      throw new PreviewError("Forbidden", "FORBIDDEN");
    }
    return preview;
  }

  await delKey(pendingPreviewKey(input.previewId));

  const db = getDb();
  const preview = await findListingPreviewById(db, input.previewId);
  if (!preview) {
    throw new PreviewError("Preview record not found", "NOT_FOUND");
  }

  return preview;
}

export async function addPreviewEmbed(sellerId: string, input: PreviewEmbedInput) {
  const embedUrl = normalizeEmbedUrl(input.url);
  if (!embedUrl) {
    throw new PreviewError("Use a YouTube or Vimeo URL", "VALIDATION");
  }

  const db = getDb();
  const listing = await findListingForSeller(db, input.listingId, sellerId);
  if (!listing) {
    throw new PreviewError("Listing not found", "NOT_FOUND");
  }

  const count = await countListingPreviews(db, input.listingId);
  if (count >= MAX_PREVIEWS) {
    throw new PreviewError(`Maximum ${MAX_PREVIEWS} previews per listing`, "VALIDATION");
  }

  return createListingPreview(db, {
    id: randomUUID(),
    listingId: input.listingId,
    type: "video_embed",
    embedUrl,
    sortOrder: count,
  });
}

export async function removePreview(sellerId: string, previewId: string, listingId: string) {
  const db = getDb();
  const removed = await deleteListingPreview(db, previewId, listingId, sellerId);
  if (!removed) {
    throw new PreviewError("Preview not found", "NOT_FOUND");
  }
}

export async function getListingPreviews(listingId: string, sellerId: string) {
  const db = getDb();
  const listing = await findListingForSeller(db, listingId, sellerId);
  if (!listing) {
    throw new PreviewError("Listing not found", "NOT_FOUND");
  }
  return listListingPreviews(db, listingId);
}

export async function getPublishedListingPreviews(listingId: string) {
  return listListingPreviews(getDb(), listingId);
}
