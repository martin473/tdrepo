import { eq } from "drizzle-orm";

import { orders } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { getDb } from "@/lib/db";
import type { CartItem } from "@/modules/commerce/schemas";
import { orderTotalCents } from "@/modules/payments/checkout.logic";
import { createPendingOrder } from "@/modules/payments/order.repository";
import { findSellerAccountByUserId } from "@/modules/payments/repository";
import { getStripe, isStripeConfigured } from "@/modules/payments/stripe.client";

export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly code: "EMPTY_CART" | "NOT_CONFIGURED" | "SELLER_NOT_READY",
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

export async function createStripeCheckoutSession(
  buyerId: string,
  items: CartItem[],
): Promise<{ url: string; orderId: string }> {
  if (items.length === 0) {
    throw new CheckoutError("Cart is empty", "EMPTY_CART");
  }

  if (!isStripeConfigured()) {
    throw new CheckoutError("Stripe is not configured", "NOT_CONFIGURED");
  }

  const db = getDb();
  const totalCents = orderTotalCents(items);

  for (const item of items) {
    if (item.priceCents > 0) {
      const seller = await findSellerAccountByUserId(db, item.sellerId);
      if (seller?.payoutStatus !== "active" || !seller.stripeAccountId) {
        throw new CheckoutError(
          `Seller payout account is not ready for "${item.title}"`,
          "SELLER_NOT_READY",
        );
      }
    }
  }

  const { order } = await createPendingOrder(db, {
    buyerId,
    totalCents,
    lineItems: items.map((item) => ({
      listingId: item.listingId,
      sellerId: item.sellerId,
      priceCents: item.priceCents,
    })),
  });

  const stripe = getStripe();
  const appUrl = getEnv().NEXT_PUBLIC_APP_URL;

  const lineItems = items.map((item) => ({
    quantity: 1,
    price_data: {
      currency: "usd" as const,
      unit_amount: item.priceCents,
      product_data: { name: item.title },
    },
  }));

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    success_url: `${appUrl}/checkout/success?order=${order.id}`,
    cancel_url: `${appUrl}/checkout/cancel?order=${order.id}`,
    client_reference_id: order.id,
    metadata: { orderId: order.id, buyerId },
  });

  await db
    .update(orders)
    .set({ stripeCheckoutSessionId: session.id, updatedAt: new Date() })
    .where(eq(orders.id, order.id));

  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL");
  }

  return { url: session.url, orderId: order.id };
}
