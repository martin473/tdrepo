import { eq } from "drizzle-orm";

import { orders } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { getDb } from "@/lib/db";
import type { CartItem } from "@/modules/commerce/schemas";
import { orderTotalCents } from "@/modules/payments/checkout.logic";
import { createPendingOrder } from "@/modules/payments/order.repository";
import { CheckoutError } from "@/modules/payments/stripe.checkout";

export function getPayPalClientId(): string | undefined {
  return process.env.PAYPAL_CLIENT_ID;
}

export function getPayPalClientSecret(): string | undefined {
  return process.env.PAYPAL_CLIENT_SECRET;
}

export function isPayPalConfigured(): boolean {
  return Boolean(getPayPalClientId() && getPayPalClientSecret());
}

function getPayPalBaseUrl(): string {
  return process.env.PAYPAL_MODE === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

async function getPayPalAccessToken(): Promise<string> {
  const clientId = getPayPalClientId();
  const clientSecret = getPayPalClientSecret();
  if (!clientId || !clientSecret) {
    throw new Error("PayPal is not configured");
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    throw new Error("Failed to obtain PayPal access token");
  }

  const payload = (await response.json()) as { access_token: string };
  return payload.access_token;
}

export async function createPayPalOrder(
  buyerId: string,
  items: CartItem[],
): Promise<{ url: string; orderId: string; paypalOrderId: string }> {
  if (items.length === 0) {
    throw new CheckoutError("Cart is empty", "EMPTY_CART");
  }

  if (!isPayPalConfigured()) {
    throw new CheckoutError("PayPal is not configured", "NOT_CONFIGURED");
  }

  const db = getDb();
  const totalCents = orderTotalCents(items);
  const appUrl = getEnv().NEXT_PUBLIC_APP_URL;

  const { order } = await createPendingOrder(db, {
    buyerId,
    totalCents,
    lineItems: items.map((item) => ({
      listingId: item.listingId,
      sellerId: item.sellerId,
      priceCents: item.priceCents,
    })),
  });

  const accessToken = await getPayPalAccessToken();
  const amount = (totalCents / 100).toFixed(2);

  const response = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: { currency_code: "USD", value: amount },
          custom_id: order.id,
          description: `tdsite order ${order.id}`,
        },
      ],
      application_context: {
        return_url: `${appUrl}/checkout/success?order=${order.id}`,
        cancel_url: `${appUrl}/checkout/cancel?order=${order.id}`,
        user_action: "PAY_NOW",
      },
    }),
  });

  const [payload, responseText] = await readPayPalResponse<PayPalOrderResponse>(response);
  if (!response.ok) {
    throw new Error(`PayPal order creation failed: ${responseText}`);
  }

  const paypalOrderId = payload.id;
  const approveLink = payload.links?.find((link) => link.rel === "approve")?.href;

  if (!paypalOrderId || !approveLink) {
    throw new Error("PayPal did not return an approval URL");
  }

  await db
    .update(orders)
    .set({ stripeCheckoutSessionId: paypalOrderId, updatedAt: new Date() })
    .where(eq(orders.id, order.id));

  return { url: approveLink, orderId: order.id, paypalOrderId };
}

export async function verifyPayPalWebhook(
  request: Request,
  body: string,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    return process.env.NODE_ENV === "development";
  }

  const transmissionId = request.headers.get("paypal-transmission-id");
  const transmissionTime = request.headers.get("paypal-transmission-time");
  const certUrl = request.headers.get("paypal-cert-url");
  const authAlgo = request.headers.get("paypal-auth-algo");
  const transmissionSig = request.headers.get("paypal-transmission-sig");

  if (!transmissionId || !transmissionTime || !certUrl || !authAlgo || !transmissionSig) {
    return false;
  }

  if (!isPayPalConfigured()) {
    return false;
  }

  const accessToken = await getPayPalAccessToken();
  const response = await fetch(`${getPayPalBaseUrl()}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSig,
      transmission_time: transmissionTime,
      webhook_id: webhookId,
      webhook_event: JSON.parse(body),
    }),
  });

  const [payload] = await readPayPalResponse<PayPalVerifyResponse>(response);
  return response.ok && payload.verification_status === "SUCCESS";
}

type PayPalOrderResponse = {
  id?: string;
  links?: { rel: string; href: string }[];
};

type PayPalVerifyResponse = {
  verification_status?: string;
};

async function readPayPalResponse<T extends Record<string, unknown>>(
  response: Response,
): Promise<[T, string]> {
  const responseText = await response.text();
  const payload = responseText ? (JSON.parse(responseText) as T) : ({} as T);
  return [payload, responseText];
}
