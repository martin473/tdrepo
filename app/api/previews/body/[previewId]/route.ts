import { auth } from "@/auth";
import { putLocalObject } from "@/lib/local-storage";
import { getJson } from "@/lib/redis";
import { pendingPreviewKey, type PendingPreview } from "@/modules/previews/schemas";

type RouteContext = {
  params: Promise<{ previewId: string }>;
};

export async function PUT(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { previewId } = await context.params;
  const pending = await getJson<PendingPreview>(pendingPreviewKey(previewId));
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
