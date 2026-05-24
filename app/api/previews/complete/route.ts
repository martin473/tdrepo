import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { completePreviewUpload, PreviewError } from "@/modules/previews/service";
import { previewCompleteSchema } from "@/modules/previews/schemas";

function errorResponse(error: unknown) {
  if (error instanceof PreviewError) {
    const status = error.code === "NOT_FOUND" ? 404 : 400;
    return NextResponse.json({ error: error.message, code: error.code }, { status });
  }
  console.error(error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = previewCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const preview = await completePreviewUpload(session.user.id, parsed.data);
    return NextResponse.json({ previewId: preview.id, type: preview.type });
  } catch (error) {
    return errorResponse(error);
  }
}
