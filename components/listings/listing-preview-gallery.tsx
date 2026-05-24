import { isVideoR2Key } from "@/modules/previews/schemas";

type PreviewItem = {
  id: string;
  type: string;
  embedUrl: string | null;
  r2Key: string | null;
};

type ListingPreviewGalleryProps = {
  previews: PreviewItem[];
};

export function ListingPreviewGallery({ previews }: ListingPreviewGalleryProps) {
  if (previews.length === 0) return null;

  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-lg font-semibold">Preview</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {previews.map((p) => (
          <div key={p.id} className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
            {p.type === "video_embed" && p.embedUrl ? (
              <div className="aspect-video">
                <iframe
                  src={p.embedUrl}
                  title="Listing preview"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : p.r2Key && isVideoR2Key(p.r2Key) ? (
              <video
                src={`/api/previews/media/${p.id}`}
                controls
                className="aspect-video w-full bg-black"
              />
            ) : p.r2Key ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/previews/media/${p.id}`}
                alt=""
                className="aspect-video w-full object-cover"
              />
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
