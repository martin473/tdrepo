import { eq } from "drizzle-orm";

import { auth } from "@/auth";
import { listingPreviews } from "@/db/schema";
import { getDb } from "@/lib/db";
import { getLocalObjectBuffer, localObjectExists, useLocalStorage } from "@/lib/local-storage";
import { createPresignedGetUrl } from "@/lib/r2";

type RouteContext = {
  params: Promise<{ previewId: string }>;
};

function contentTypeForKey(r2Key: string): string {
  const lower = r2Key.toLowerCase();
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

async function canAccessPreview(preview: { listing: { status: string; sellerId: string } }) {
  if (preview.listing.status === "published") return true;
  const session = await auth();
  return session?.user?.id === preview.listing.sellerId;
}

export async function GET(_request: Request, context: RouteContext) {
  const { previewId } = await context.params;
  const db = getDb();

  const preview = await db.query.listingPreviews.findFirst({
    where: eq(listingPreviews.id, previewId),
    with: { listing: true },
  });

  if (!preview?.r2Key || !(await canAccessPreview(preview))) {
    return new Response("Not found", { status: 404 });
  }

  if (useLocalStorage() && (await localObjectExists(preview.r2Key))) {
    const buffer = await getLocalObjectBuffer(preview.r2Key);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentTypeForKey(preview.r2Key),
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  try {
    const url = await createPresignedGetUrl(preview.r2Key);
    return Response.redirect(url, 302);
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
