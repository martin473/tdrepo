import { inngest } from "@/lib/inngest";
import { getEnv } from "@/lib/env";
import { processUploadFile } from "@/modules/uploads/process";

export const processUpload = inngest.createFunction(
  { id: "process-upload", triggers: [{ event: "upload/completed" }] },
  async ({ event }) => {
    await processUploadFile(event.data.fileId);
  },
);

function shouldProcessUploadsInline(): boolean {
  return getEnv().NODE_ENV !== "production" && process.env.INNGEST_FORCE_QUEUE !== "true";
}

/** Queue scan/validation. In local dev, runs inline so Inngest is not required. */
export async function enqueueUploadProcessing(fileId: string): Promise<void> {
  if (shouldProcessUploadsInline()) {
    await processUploadFile(fileId);
    return;
  }

  try {
    await inngest.send({ name: "upload/completed", data: { fileId } });
  } catch {
    await processUploadFile(fileId);
  }
}
