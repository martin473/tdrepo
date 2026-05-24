import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { purchases } from "@/db/schema";
import { getDb } from "@/lib/db";
import { createPresignedGetUrl } from "@/lib/r2";
import { getPrimaryFileForListing } from "@/modules/uploads/repository";

type RouteProps = {
  params: Promise<{ purchaseId: string }>;
};

export async function GET(_request: Request, { params }: RouteProps) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Sign in required", { status: 401 });
  }

  const { purchaseId } = await params;
  const db = getDb();

  const purchase = await db.query.purchases.findFirst({
    where: eq(purchases.id, purchaseId),
    with: { downloadGrants: true },
  });

  if (!purchase || purchase.buyerId !== session.user.id) {
    return new Response("Not found", { status: 404 });
  }

  const activeGrant = purchase.downloadGrants.find((g) => g.status === "active");
  if (!activeGrant) {
    return new Response("Download revoked", { status: 403 });
  }

  const file = await getPrimaryFileForListing(db, purchase.listingId);
  if (!file || file.scanStatus !== "clean") {
    return new Response("File unavailable", { status: 404 });
  }

  const url = await createPresignedGetUrl(file.r2Key);
  redirect(url);
}
