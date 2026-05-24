import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { enqueueUploadProcessing } from "@/jobs/process-upload";
import { findListingFileById, findListingForSeller } from "@/modules/uploads/repository";
import { UploadError } from "@/modules/uploads/service";

const bodySchema = z.object({
  fileId: z.string().uuid(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "fileId required" }, { status: 400 });
  }

  const db = getDb();
  const file = await findListingFileById(db, parsed.data.fileId);
  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const listing = await findListingForSeller(db, file.listingId, session.user.id);
  if (!listing) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (file.scanStatus !== "pending" && file.scanStatus !== "failed") {
    return NextResponse.json({ scanStatus: file.scanStatus });
  }

  try {
    await enqueueUploadProcessing(file.id);
    const updated = await findListingFileById(db, file.id);
    return NextResponse.json({ scanStatus: updated?.scanStatus ?? file.scanStatus });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Could not process file" }, { status: 500 });
  }
}
