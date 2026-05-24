import { z } from "zod";

export const PREVIEW_MAX_BYTES = 100 * 1024 * 1024;

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov"];

export const previewInitSchema = z.object({
  listingId: z.string().uuid(),
  filename: z.string().min(1).max(255),
  sizeBytes: z.number().int().positive(),
  contentType: z.string().min(1).max(200).default("application/octet-stream"),
});

export const previewCompleteSchema = z.object({
  previewId: z.string().uuid(),
});

export const previewEmbedSchema = z.object({
  listingId: z.string().uuid(),
  url: z.string().url().max(2000),
});

export type PreviewInitInput = z.infer<typeof previewInitSchema>;
export type PreviewCompleteInput = z.infer<typeof previewCompleteSchema>;
export type PreviewEmbedInput = z.infer<typeof previewEmbedSchema>;

export type PendingPreview = {
  listingId: string;
  sellerId: string;
  r2Key: string;
  filename: string;
  sizeBytes: number;
  contentType: string;
  mediaKind: "image" | "video";
};

export function pendingPreviewKey(previewId: string): string {
  return `preview:pending:${previewId}`;
}

export function validatePreviewFilename(filename: string): { ok: true; mediaKind: "image" | "video" } | { ok: false; reason: string } {
  const lower = filename.toLowerCase();
  if (IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return { ok: true, mediaKind: "image" };
  }
  if (VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return { ok: true, mediaKind: "video" };
  }
  return {
    ok: false,
    reason: "Preview must be an image (jpg, png, webp, gif) or video (mp4, webm, mov)",
  };
}

export function isVideoR2Key(r2Key: string): boolean {
  const lower = r2Key.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function normalizeEmbedUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === "youtube.com" || host === "m.youtube.com") {
    if (url.pathname.startsWith("/embed/")) {
      return `https://www.youtube.com/embed/${url.pathname.split("/")[2]}`;
    }
    const id = url.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === "vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  if (host === "player.vimeo.com" && url.pathname.startsWith("/video/")) {
    const id = url.pathname.split("/")[2];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  return null;
}
