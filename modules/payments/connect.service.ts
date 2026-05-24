import { getEnv } from "@/lib/env";
import { getDb } from "@/lib/db";
import {
  canPublishPaidListing,
  payoutStatusFromStripeAccount,
} from "@/modules/payments/connect.logic";
import {
  ensureSellerAccount,
  findSellerAccountByUserId,
  setSellerStripeAccountId,
  updateSellerPayoutStatusByStripeId,
} from "@/modules/payments/repository";
import type { StripeAccountSnapshot } from "@/modules/payments/schemas";
import { getStripe, isStripeConfigured } from "@/modules/payments/stripe.client";

export class ConnectError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_CONFIGURED" | "MISSING_EMAIL",
  ) {
    super(message);
    this.name = "ConnectError";
  }
}

export async function getSellerPayoutStatus(userId: string) {
  const account = await findSellerAccountByUserId(getDb(), userId);
  return account?.payoutStatus ?? "not_started";
}

export async function getSellerConnectSummary(userId: string) {
  const account = await findSellerAccountByUserId(getDb(), userId);
  return {
    payoutStatus: account?.payoutStatus ?? ("not_started" as const),
    stripeAccountId: account?.stripeAccountId ?? null,
    stripeConfigured: isStripeConfigured(),
  };
}

export async function assertPaidListingAllowed(userId: string, priceCents: number) {
  const payoutStatus = await getSellerPayoutStatus(userId);
  const gate = canPublishPaidListing(priceCents, payoutStatus);
  if (!gate.ok) {
    throw new ConnectError(gate.message, "NOT_CONFIGURED");
  }
}

export async function createConnectOnboardingUrl(userId: string, email: string | null | undefined) {
  if (!isStripeConfigured()) {
    throw new ConnectError("Stripe is not configured on this environment", "NOT_CONFIGURED");
  }

  if (!email) {
    throw new ConnectError("Account email is required for Stripe onboarding", "MISSING_EMAIL");
  }

  const db = getDb();
  const stripe = getStripe();
  const appUrl = getEnv().NEXT_PUBLIC_APP_URL;

  let sellerAccount = await ensureSellerAccount(db, userId);

  if (!sellerAccount.stripeAccountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email,
      metadata: { userId },
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });

    sellerAccount = await setSellerStripeAccountId(db, userId, account.id, "pending");
  }

  const link = await stripe.accountLinks.create({
    account: sellerAccount.stripeAccountId!,
    refresh_url: `${appUrl}/dashboard/selling/onboard`,
    return_url: `${appUrl}/dashboard/selling?onboarded=1`,
    type: "account_onboarding",
  });

  return link.url;
}

export async function applyStripeAccountUpdated(account: StripeAccountSnapshot) {
  const payoutStatus = payoutStatusFromStripeAccount(account);
  return updateSellerPayoutStatusByStripeId(getDb(), account.id, payoutStatus);
}
