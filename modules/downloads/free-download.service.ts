import { getDb } from "@/lib/db";
import { fulfillOrder } from "@/modules/payments/fulfillment.service";
import { createPendingOrder, findPurchaseByBuyerAndListing } from "@/modules/payments/order.repository";
import { getPublicListing } from "@/modules/search/service";

export async function grantFreeListingDownload(buyerId: string, listingId: string) {
  const listing = await getPublicListing(listingId);
  if (!listing || listing.priceCents !== 0) {
    throw new Error("Listing is not free");
  }

  const db = getDb();
  const existing = await findPurchaseByBuyerAndListing(db, buyerId, listingId);
  if (existing) {
    return { purchaseId: existing.id, alreadyOwned: true as const };
  }

  const { order, lineItems } = await createPendingOrder(db, {
    buyerId,
    totalCents: 0,
    lineItems: [
      {
        listingId: listing.id,
        sellerId: listing.sellerId,
        priceCents: 0,
      },
    ],
  });

  await fulfillOrder(order.id);
  const purchase = await findPurchaseByBuyerAndListing(db, buyerId, listingId);
  return {
    purchaseId: purchase!.id,
    alreadyOwned: false as const,
    orderId: order.id,
    lineItemId: lineItems[0]!.id,
  };
}
