import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { enqueueUploadProcessing } from "@/jobs/process-upload";
import { findListingFileById } from "@/modules/uploads/repository";
import { completeUpload, UploadError } from "@/modules/uploads/service";
import { uploadCompleteSchema } from "@/modules/uploads/schemas";

function errorResponse(error: unknown) {
  if (error instanceof UploadError) {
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
    const parsed = uploadCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const file = await completeUpload(session.user.id, parsed.data);
    await enqueueUploadProcessing(file.id);

    const updated = await findListingFileById(getDb(), file.id);

    return NextResponse.json(
      {
        fileId: file.id,
        scanStatus: updated?.scanStatus ?? file.scanStatus,
        status: updated?.scanStatus === "clean" ? "ready" : "processing",
      },
      { status: updated?.scanStatus === "clean" ? 200 : 202 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
