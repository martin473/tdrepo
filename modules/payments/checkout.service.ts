import { getDb } from "@/lib/db";
import type { CartItem } from "@/modules/commerce/schemas";
import { orderTotalCents } from "@/modules/payments/checkout.logic";
import { fulfillOrder } from "@/modules/payments/fulfillment.service";
import {
  createPendingOrder,
  findOrderByStripeSession,
  recordPaymentEvent,
} from "@/modules/payments/order.repository";
import {
  CheckoutError,
  createStripeCheckoutSession,
} from "@/modules/payments/stripe.checkout";

export { CheckoutError };

export async function startCheckout(buyerId: string, items: CartItem[]) {
  if (items.length === 0) {
    throw new CheckoutError("Cart is empty", "EMPTY_CART");
  }

  const totalCents = orderTotalCents(items);

  if (totalCents === 0) {
    const db = getDb();
    const { order } = await createPendingOrder(db, {
      buyerId,
      totalCents: 0,
      lineItems: items.map((item) => ({
        listingId: item.listingId,
        sellerId: item.sellerId,
        priceCents: 0,
      })),
    });

    await fulfillOrder(order.id);
    return { type: "free" as const, orderId: order.id };
  }

  const session = await createStripeCheckoutSession(buyerId, items);
  return { type: "stripe" as const, ...session };
}

export async function handleCheckoutSessionCompleted(input: {
  eventId: string;
  sessionId: string;
  orderId?: string;
}) {
  const db = getDb();

  const isNew = await recordPaymentEvent(db, "stripe", input.eventId);
  if (!isNew) return { duplicate: true as const };

  let orderId = input.orderId;
  if (!orderId) {
    const order = await findOrderByStripeSession(db, input.sessionId);
    orderId = order?.id;
  }

  if (!orderId) {
    throw new Error("Order not found for checkout session");
  }

  await fulfillOrder(orderId);
  return { duplicate: false as const, orderId };
}

export async function handlePayPalOrderCompleted(input: {
  eventId: string;
  paypalOrderId: string;
  orderId?: string;
}) {
  const db = getDb();

  const isNew = await recordPaymentEvent(db, "paypal", input.eventId);
  if (!isNew) return { duplicate: true as const };

  let orderId = input.orderId;
  if (!orderId) {
    const order = await findOrderByStripeSession(db, input.paypalOrderId);
    orderId = order?.id;
  }

  if (!orderId) {
    throw new Error("Order not found for PayPal order");
  }

  await fulfillOrder(orderId);
  return { duplicate: false as const, orderId };
}
