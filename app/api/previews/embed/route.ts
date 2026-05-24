import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { addPreviewEmbed, PreviewError } from "@/modules/previews/service";
import { previewEmbedSchema } from "@/modules/previews/schemas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = previewEmbedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const preview = await addPreviewEmbed(session.user.id, parsed.data);
    return NextResponse.json({ previewId: preview.id, embedUrl: preview.embedUrl });
  } catch (error) {
    if (error instanceof PreviewError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
