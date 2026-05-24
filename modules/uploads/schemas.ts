import { z } from "zod";

export const uploadInitSchema = z.object({
  listingId: z.string().uuid(),
  filename: z.string().min(1).max(255),
  sizeBytes: z.number().int().positive(),
  contentType: z.string().min(1).max(200).default("application/octet-stream"),
});

export const uploadCompleteSchema = z.object({
  fileId: z.string().uuid(),
  uploadId: z.string().optional(),
  parts: z
    .array(
      z.object({
        partNumber: z.number().int().positive(),
        etag: z.string().min(1),
      }),
    )
    .optional(),
});

export type UploadInitInput = z.infer<typeof uploadInitSchema>;
export type UploadCompleteInput = z.infer<typeof uploadCompleteSchema>;

export type PendingUpload = {
  listingId: string;
  sellerId: string;
  r2Key: string;
  filename: string;
  sizeBytes: number;
  contentType: string;
  uploadId?: string;
  method: "put" | "multipart" | "dev";
};

export const FREE_MAX_BYTES = 250 * 1024 * 1024;
export const PAID_MAX_BYTES = 16 * 1024 * 1024 * 1024;

export function maxBytesForPrice(priceCents: number): number {
  return priceCents > 0 ? PAID_MAX_BYTES : FREE_MAX_BYTES;
}

export function pendingUploadKey(fileId: string): string {
  return `upload:pending:${fileId}`;
}
