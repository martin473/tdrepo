import { isVideoR2Key } from "@/modules/previews/schemas";

export type PublicPreviewSummary = {
  id: string;
  type: string;
  embedUrl: string | null;
  isVideo: boolean;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
};

export function youtubeIdFromEmbedUrl(embedUrl: string): string | null {
  const match = embedUrl.match(/youtube\.com\/embed\/([^?&/]+)/);
  return match?.[1] ?? null;
}

export function vimeoIdFromEmbedUrl(embedUrl: string): string | null {
  const match = embedUrl.match(/vimeo\.com\/video\/(\d+)/);
  return match?.[1] ?? null;
}

export function thumbnailUrlForPreview(preview: {
  id: string;
  type: string;
  embedUrl: string | null;
  r2Key: string | null;
}): string | null {
  if (preview.type === "video_embed" && preview.embedUrl) {
    const youtubeId = youtubeIdFromEmbedUrl(preview.embedUrl);
    if (youtubeId) {
      return `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;
    }
    const vimeoId = vimeoIdFromEmbedUrl(preview.embedUrl);
    if (vimeoId) {
      return `https://vumbnail.com/${vimeoId}.jpg`;
    }
    return null;
  }

  if (preview.r2Key && !isVideoR2Key(preview.r2Key)) {
    return `/api/previews/media/${preview.id}`;
  }

  return null;
}

export function toPublicPreviewSummary(preview: {
  id: string;
  type: string;
  embedUrl: string | null;
  r2Key: string | null;
}): PublicPreviewSummary {
  const isVideo =
    preview.type === "video_embed" || (preview.r2Key ? isVideoR2Key(preview.r2Key) : false);

  return {
    id: preview.id,
    type: preview.type,
    embedUrl: preview.embedUrl,
    isVideo,
    thumbnailUrl: thumbnailUrlForPreview(preview),
    mediaUrl: preview.r2Key ? `/api/previews/media/${preview.id}` : null,
  };
}
