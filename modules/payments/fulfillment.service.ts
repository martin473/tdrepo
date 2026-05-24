import { createHash, randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";

import { sellerAccounts } from "@/db/schema";
import { getDb } from "@/lib/db";
import { inngest } from "@/lib/inngest";
import { sellerNetCents } from "@/modules/payments/checkout.logic";
import {
  createPurchaseWithGrant,
  findOrderById,
  markOrderCompleted,
  markOrderPaid,
} from "@/modules/payments/order.repository";
import { getStripe, isStripeConfigured } from "@/modules/payments/stripe.client";

export function hashDownloadToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createDownloadToken(): { token: string; tokenHash: string } {
  const token = randomUUID();
  return { token, tokenHash: hashDownloadToken(token) };
}

export async function fulfillOrder(orderId: string): Promise<{ downloadTokens: string[] }> {
  const db = getDb();
  const order = await findOrderById(db, orderId);
  if (!order) throw new Error("Order not found");

  const downloadTokens: string[] = [];

  for (const lineItem of order.lineItems) {
    const { token, tokenHash } = createDownloadToken();
    await createPurchaseWithGrant(db, {
      buyerId: order.buyerId!,
      listingId: lineItem.listingId,
      orderLineItemId: lineItem.id,
      pricePaidCents: lineItem.priceCents,
      tokenHash,
    });
    downloadTokens.push(token);
  }

  await markOrderPaid(db, orderId);

  if (isStripeConfigured() && order.totalCents > 0) {
    await transferSellerPayouts(orderId, order.lineItems);
  }

  await markOrderCompleted(db, orderId);

  try {
    await inngest.send({
      name: "email/send.requested",
      data: {
        type: "purchase_confirmation",
        buyerId: order.buyerId!,
        orderId,
      },
    });
  } catch {
    // Email is best-effort when Inngest is unavailable.
  }

  return { downloadTokens };
}

async function transferSellerPayouts(
  orderId: string,
  lineItems: {
    id: string;
    sellerId: string;
    priceCents: number;
  }[],
) {
  const stripe = getStripe();
  const db = getDb();

  for (const item of lineItems) {
    if (item.priceCents <= 0) continue;

    const sellerAccount = await db.query.sellerAccounts.findFirst({
      where: eq(sellerAccounts.userId, item.sellerId),
    });

    if (!sellerAccount?.stripeAccountId) continue;

    const amount = sellerNetCents(item.priceCents);
    if (amount <= 0) continue;

    await stripe.transfers.create({
      amount,
      currency: "usd",
      destination: sellerAccount.stripeAccountId,
      transfer_group: orderId,
      metadata: { orderLineItemId: item.id },
    });
  }
}
