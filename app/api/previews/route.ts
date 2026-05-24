import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getListingPreviews, PreviewError, removePreview } from "@/modules/previews/service";
import { isVideoR2Key } from "@/modules/previews/schemas";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const listingId = new URL(request.url).searchParams.get("listingId");
  if (!listingId) {
    return NextResponse.json({ error: "listingId required" }, { status: 400 });
  }

  try {
    const previews = await getListingPreviews(listingId, session.user.id);
    return NextResponse.json({
      previews: previews.map((p) => ({
        id: p.id,
        type: p.type,
        embedUrl: p.embedUrl,
        mediaUrl: p.r2Key ? `/api/previews/media/${p.id}` : null,
        isVideo: p.r2Key ? isVideoR2Key(p.r2Key) : false,
      })),
    });
  } catch (error) {
    if (error instanceof PreviewError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const listingId = new URL(request.url).searchParams.get("listingId");
  const previewId = new URL(request.url).searchParams.get("previewId");
  if (!listingId || !previewId) {
    return NextResponse.json({ error: "listingId and previewId required" }, { status: 400 });
  }

  try {
    await removePreview(session.user.id, previewId, listingId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof PreviewError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
