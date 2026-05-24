import { auth } from "@/auth";
import { putLocalObject } from "@/lib/local-storage";
import { getJson } from "@/lib/redis";
import { pendingUploadKey, type PendingUpload } from "@/modules/uploads/schemas";

type RouteContext = {
  params: Promise<{ fileId: string }>;
};

export async function PUT(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { fileId } = await context.params;
  const pending = await getJson<PendingUpload>(pendingUploadKey(fileId));
  if (!pending || pending.sellerId !== session.user.id) {
    return new Response("Upload session not found", { status: 404 });
  }

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length === 0) {
    return new Response("Empty body", { status: 400 });
  }

  await putLocalObject(pending.r2Key, body);
  return new Response(null, { status: 200 });
}
