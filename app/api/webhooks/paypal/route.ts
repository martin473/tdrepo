import { NextResponse } from "next/server";

import { handlePayPalOrderCompleted } from "@/modules/payments/checkout.service";
import { verifyPayPalWebhook } from "@/modules/payments/paypal.service";

type PayPalWebhookEvent = {
  id: string;
  event_type: string;
  resource: {
    id?: string;
    custom_id?: string;
    purchase_units?: { custom_id?: string }[];
    supplementary_data?: {
      related_ids?: {
        order_id?: string;
      };
    };
  };
};

function extractPayPalOrderContext(event: PayPalWebhookEvent) {
  const paypalOrderId =
    event.resource.supplementary_data?.related_ids?.order_id ?? event.resource.id;
  const orderId =
    event.resource.custom_id ?? event.resource.purchase_units?.[0]?.custom_id;

  return { paypalOrderId, orderId };
}

export async function POST(request: Request) {
  const body = await request.text();

  const verified = await verifyPayPalWebhook(request, body);
  if (!verified) {
    return NextResponse.json({ error: "Invalid PayPal webhook" }, { status: 400 });
  }

  let event: PayPalWebhookEvent;
  try {
    event = JSON.parse(body) as PayPalWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    event.event_type === "CHECKOUT.ORDER.APPROVED" ||
    event.event_type === "PAYMENT.CAPTURE.COMPLETED"
  ) {
    const { paypalOrderId, orderId } = extractPayPalOrderContext(event);

    if (paypalOrderId || orderId) {
      await handlePayPalOrderCompleted({
        eventId: event.id,
        paypalOrderId: paypalOrderId ?? "",
        orderId,
      });
    }
  }

  return NextResponse.json({ received: true });
}
