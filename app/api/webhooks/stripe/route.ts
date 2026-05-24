import { NextResponse } from "next/server";

import { applyStripeAccountUpdated } from "@/modules/payments/connect.service";
import { handleCheckoutSessionCompleted } from "@/modules/payments/checkout.service";
import { stripeAccountSnapshotSchema } from "@/modules/payments/schemas";
import { getStripe } from "@/modules/payments/stripe.client";

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Stripe webhooks are not configured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const body = await request.text();
  let event;

  try {
    event = getStripe().webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  if (event.type === "account.updated") {
    const parsed = stripeAccountSnapshotSchema.safeParse(event.data.object);
    if (parsed.success) {
      await applyStripeAccountUpdated(parsed.data);
    }
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    await handleCheckoutSessionCompleted({
      eventId: event.id,
      sessionId: session.id,
      orderId: session.metadata?.orderId ?? session.client_reference_id ?? undefined,
    });
  }

  return NextResponse.json({ received: true });
}
