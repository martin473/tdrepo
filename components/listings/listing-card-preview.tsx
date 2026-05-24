"use client";

import { useEffect, useState } from "react";

import type { PublicPreviewSummary } from "@/modules/previews/summary";

type VideoPosterProps = {
  src: string;
  className?: string;
};

/** Extract first frame from a video URL for use as a static poster. */
function VideoPoster({ src, className }: VideoPosterProps) {
  const [posterUrl, setPosterUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = src;

    const capture = () => {
      if (cancelled || !video.videoWidth) return;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setPosterUrl(canvas.toDataURL("image/png"));
    };

    video.addEventListener("loadeddata", () => {
      if (video.currentTime < 0.001) {
        capture();
        return;
      }
      video.currentTime = 0;
    });
    video.addEventListener("seeked", capture);

    return () => {
      cancelled = true;
      video.src = "";
      video.load();
    };
  }, [src]);

  if (posterUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={posterUrl} alt="" className={className} />;
  }

  return <div className={`animate-pulse bg-zinc-800 ${className ?? ""}`} />;
}

type ListingCardPreviewProps = {
  title: string;
  preview: PublicPreviewSummary;
};

export function ListingCardPreview({ title, preview }: ListingCardPreviewProps) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPlaying(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playing]);

  function startPlayback(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    setPlaying(true);
  }

  if (playing) {
    return (
      <div
        className="aspect-video w-full overflow-hidden bg-black"
        onClick={(event) => event.stopPropagation()}
      >
        {preview.type === "video_embed" && preview.embedUrl ? (
          <iframe
            src={`${preview.embedUrl}?autoplay=1`}
            title={`Preview: ${title}`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : preview.mediaUrl ? (
          <video
            src={preview.mediaUrl}
            controls
            autoPlay
            playsInline
            className="h-full w-full object-contain"
          />
        ) : null}
      </div>
    );
  }

  const posterClass = "h-full w-full object-contain";

  return (
    <button
      type="button"
      onClick={startPlayback}
      className="group relative block aspect-video w-full overflow-hidden bg-black"
      aria-label={`Play preview for ${title}`}
    >
      {preview.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview.thumbnailUrl} alt="" className={posterClass} />
      ) : preview.mediaUrl ? (
        <VideoPoster src={preview.mediaUrl} className={posterClass} />
      ) : (
        <div className="flex h-full items-center justify-center bg-zinc-800 text-sm text-zinc-500">
          Video preview
        </div>
      )}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-lg">
          ▶
        </span>
      </span>
    </button>
  );
}
