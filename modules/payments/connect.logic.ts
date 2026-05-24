import type { PayoutStatus, StripeAccountSnapshot } from "@/modules/payments/schemas";

export function payoutStatusFromStripeAccount(account: StripeAccountSnapshot): PayoutStatus {
  if (account.charges_enabled && account.payouts_enabled) {
    return "active";
  }

  if (account.requirements?.disabled_reason) {
    return "restricted";
  }

  if (account.details_submitted) {
    return "pending";
  }

  return "not_started";
}

export function requiresPayoutSetup(priceCents: number): boolean {
  return priceCents > 0;
}

export type PaidListingGateResult =
  | { ok: true }
  | { ok: false; message: string };

export function canPublishPaidListing(
  priceCents: number,
  payoutStatus: PayoutStatus | null | undefined,
): PaidListingGateResult {
  if (!requiresPayoutSetup(priceCents)) {
    return { ok: true };
  }

  if (payoutStatus === "active") {
    return { ok: true };
  }

  return {
    ok: false,
    message:
      "Connect Stripe to publish paid listings. Free listings do not require payout setup.",
  };
}
