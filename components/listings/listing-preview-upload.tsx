"use client";

import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";

type PreviewRecord = {
  id: string;
  type: string;
  embedUrl: string | null;
  mediaUrl: string | null;
  isVideo: boolean;
};

type ListingPreviewUploadProps = {
  listingId: string;
  initialPreviews: PreviewRecord[];
};

export function ListingPreviewUpload({
  listingId,
  initialPreviews,
}: ListingPreviewUploadProps) {
  const [previews, setPreviews] = useState<PreviewRecord[]>(initialPreviews);
  const [status, setStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [embedUrl, setEmbedUrl] = useState("");

  const refreshPreviews = useCallback(async () => {
    const res = await fetch(`/api/previews?listingId=${listingId}`);
    if (res.ok) {
      const data = (await res.json()) as { previews: PreviewRecord[] };
      setPreviews(data.previews);
    }
  }, [listingId]);

  async function uploadFile(selected: File) {
    setUploading(true);
    setStatus("Uploading preview…");

    try {
      const initRes = await fetch("/api/previews/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          filename: selected.name,
          sizeBytes: selected.size,
          contentType: selected.type || "application/octet-stream",
        }),
      });

      if (!initRes.ok) {
        const err = (await initRes.json()) as { error?: string };
        throw new Error(err.error ?? "Init failed");
      }

      const init = (await initRes.json()) as {
        previewId: string;
        method: "put" | "dev";
        url?: string;
      };

      if ((init.method === "put" || init.method === "dev") && init.url) {
        const putRes = await fetch(init.url, {
          method: "PUT",
          body: selected,
          headers: { "Content-Type": selected.type || "application/octet-stream" },
        });
        if (!putRes.ok) throw new Error("Upload failed");
      }

      const completeRes = await fetch("/api/previews/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ previewId: init.previewId }),
      });
      if (!completeRes.ok) throw new Error("Failed to finalize preview");

      setStatus("Preview added.");
      await refreshPreviews();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function addEmbed(event: React.FormEvent) {
    event.preventDefault();
    if (!embedUrl.trim()) return;

    setStatus("Adding embed…");
    try {
      const res = await fetch("/api/previews/embed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, url: embedUrl.trim() }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "Could not add embed");
      }
      setEmbedUrl("");
      setStatus("Video embed added.");
      await refreshPreviews();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Embed failed");
    }
  }

  async function removePreview(previewId: string) {
    const res = await fetch(
      `/api/previews?listingId=${listingId}&previewId=${previewId}`,
      { method: "DELETE" },
    );
    if (res.ok) await refreshPreviews();
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-800 p-4">
      <div>
        <h2 className="text-lg font-semibold">Preview media</h2>
        <p className="text-sm text-zinc-400">
          Add screenshots or a demo video (mp4, webm, mov). You can also paste a YouTube or Vimeo
          link.
        </p>
      </div>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void uploadFile(file);
        }}
        className="block w-full text-sm text-zinc-300 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-100 file:px-4 file:py-2 file:text-zinc-900"
      />
      <form onSubmit={addEmbed} className="flex flex-wrap gap-2">
        <input
          type="url"
          value={embedUrl}
          onChange={(e) => setEmbedUrl(e.target.value)}
          placeholder="https://youtube.com/watch?v=… or Vimeo URL"
          className="min-w-[240px] flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
        />
        <Button type="submit" variant="outline" size="sm">
          Add embed
        </Button>
      </form>
      {status ? <p className="text-sm text-zinc-400">{status}</p> : null}
      {previews.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {previews.map((p) => (
            <li key={p.id} className="space-y-2 rounded-md bg-zinc-900 p-3">
              {p.type === "video_embed" && p.embedUrl ? (
                <div className="aspect-video overflow-hidden rounded-md bg-black">
                  <iframe
                    src={p.embedUrl}
                    title="Preview embed"
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : p.mediaUrl && p.isVideo ? (
                <video src={p.mediaUrl} controls className="aspect-video w-full rounded-md bg-black" />
              ) : p.mediaUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.mediaUrl} alt="" className="aspect-video w-full rounded-md object-cover" />
              ) : null}
              <Button type="button" variant="outline" size="sm" onClick={() => void removePreview(p.id)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
