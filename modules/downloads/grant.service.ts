import { eq } from "drizzle-orm";

import { downloadGrants, purchases } from "@/db/schema";
import { getDb } from "@/lib/db";
import { hashDownloadToken } from "@/modules/payments/fulfillment.service";

export class GrantError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_FOUND" | "REVOKED",
  ) {
    super(message);
    this.name = "GrantError";
  }
}

export async function validateDownloadToken(token: string) {
  const tokenHash = hashDownloadToken(token);
  const db = getDb();

  const grant = await db.query.downloadGrants.findFirst({
    where: eq(downloadGrants.tokenHash, tokenHash),
    with: {
      purchase: {
        with: {
          listing: {
            with: { files: true },
          },
        },
      },
    },
  });

  if (!grant) {
    throw new GrantError("Download link is invalid", "NOT_FOUND");
  }

  if (grant.status !== "active") {
    throw new GrantError("Download access has been revoked", "REVOKED");
  }

  const primaryFile = grant.purchase.listing.files.find((f) => f.isPrimary && f.scanStatus === "clean");
  if (!primaryFile) {
    throw new GrantError("File is not available", "NOT_FOUND");
  }

  return {
    grant,
    purchase: grant.purchase,
    file: primaryFile,
  };
}

export async function buyerHasListingAccess(buyerId: string, listingId: string) {
  const db = getDb();
  const purchase = await db.query.purchases.findFirst({
    where: (purchases, { and, eq }) =>
      and(eq(purchases.buyerId, buyerId), eq(purchases.listingId, listingId)),
    with: { downloadGrants: true },
  });

  if (!purchase) return false;
  return purchase.downloadGrants.some((g) => g.status === "active");
}

export async function getActiveGrantTokenForPurchase(purchaseId: string) {
  const db = getDb();
  return db.query.downloadGrants.findFirst({
    where: (downloadGrants, { and, eq }) =>
      and(eq(downloadGrants.purchaseId, purchaseId), eq(downloadGrants.status, "active")),
  });
}
