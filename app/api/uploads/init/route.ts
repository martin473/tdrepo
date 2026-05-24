import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { initUpload, UploadError } from "@/modules/uploads/service";
import { uploadInitSchema } from "@/modules/uploads/schemas";

function errorResponse(error: unknown) {
  if (error instanceof UploadError) {
    const status =
      error.code === "NOT_FOUND" ? 404 : error.code === "FORBIDDEN" ? 403 : 400;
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
    const parsed = uploadInitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const result = await initUpload(session.user.id, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
