import { eq } from "drizzle-orm";

import {
  downloadGrants,
  orderLineItems,
  orders,
  paymentEvents,
  purchases,
} from "@/db/schema";
import type { Db } from "@/lib/db";
import { platformFeeCents } from "@/modules/payments/checkout.logic";

export async function findOrderByStripeSession(db: Db, sessionId: string) {
  return db.query.orders.findFirst({
    where: eq(orders.stripeCheckoutSessionId, sessionId),
    with: { lineItems: true },
  });
}

export async function findOrderById(db: Db, orderId: string) {
  return db.query.orders.findFirst({
    where: eq(orders.id, orderId),
    with: { lineItems: true },
  });
}

export async function createPendingOrder(
  db: Db,
  input: {
    buyerId: string;
    totalCents: number;
    lineItems: {
      listingId: string;
      sellerId: string;
      priceCents: number;
    }[];
    stripeCheckoutSessionId?: string;
  },
) {
  const [order] = await db
    .insert(orders)
    .values({
      buyerId: input.buyerId,
      totalCents: input.totalCents,
      status: "pending_payment",
      stripeCheckoutSessionId: input.stripeCheckoutSessionId,
    })
    .returning();

  const lineRows = await db
    .insert(orderLineItems)
    .values(
      input.lineItems.map((item) => ({
        orderId: order!.id,
        listingId: item.listingId,
        sellerId: item.sellerId,
        priceCents: item.priceCents,
        platformFeeCents: platformFeeCents(item.priceCents),
        status: "pending" as const,
      })),
    )
    .returning();

  return { order: order!, lineItems: lineRows };
}

export async function markOrderPaid(db: Db, orderId: string) {
  await db
    .update(orders)
    .set({ status: "paid", updatedAt: new Date() })
    .where(eq(orders.id, orderId));

  await db
    .update(orderLineItems)
    .set({ status: "paid" })
    .where(eq(orderLineItems.orderId, orderId));
}

export async function markOrderCompleted(db: Db, orderId: string) {
  await db
    .update(orders)
    .set({ status: "completed", updatedAt: new Date() })
    .where(eq(orders.id, orderId));
}

export async function recordPaymentEvent(
  db: Db,
  provider: "stripe" | "paypal",
  eventId: string,
): Promise<boolean> {
  try {
    await db.insert(paymentEvents).values({ provider, eventId });
    return true;
  } catch {
    return false;
  }
}

export async function listBuyerOrders(db: Db, buyerId: string) {
  return db.query.orders.findMany({
    where: eq(orders.buyerId, buyerId),
    with: {
      lineItems: {
        with: { listing: true },
      },
    },
    orderBy: (orders, { desc }) => [desc(orders.createdAt)],
  });
}

export async function listBuyerPurchases(db: Db, buyerId: string) {
  return db.query.purchases.findMany({
    where: eq(purchases.buyerId, buyerId),
    with: {
      listing: true,
      downloadGrants: true,
    },
    orderBy: (purchases, { desc }) => [desc(purchases.createdAt)],
  });
}

export async function findPurchaseByBuyerAndListing(
  db: Db,
  buyerId: string,
  listingId: string,
) {
  return db.query.purchases.findFirst({
    where: (purchases, { and, eq }) =>
      and(eq(purchases.buyerId, buyerId), eq(purchases.listingId, listingId)),
    with: { downloadGrants: true },
  });
}

export async function createPurchaseWithGrant(
  db: Db,
  input: {
    buyerId: string;
    listingId: string;
    orderLineItemId: string;
    pricePaidCents: number;
    tokenHash: string;
  },
) {
  const [purchase] = await db
    .insert(purchases)
    .values({
      buyerId: input.buyerId,
      listingId: input.listingId,
      orderLineItemId: input.orderLineItemId,
      pricePaidCents: input.pricePaidCents,
    })
    .returning();

  const [grant] = await db
    .insert(downloadGrants)
    .values({
      purchaseId: purchase!.id,
      tokenHash: input.tokenHash,
      status: "active",
    })
    .returning();

  return { purchase: purchase!, grant: grant! };
}
