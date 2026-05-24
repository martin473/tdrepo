import { describe, expect, it } from "vitest";

import {
  canPublishPaidListing,
  payoutStatusFromStripeAccount,
  requiresPayoutSetup,
} from "@/modules/payments/connect.logic";

describe("payoutStatusFromStripeAccount", () => {
  it("returns active when charges and payouts are enabled", () => {
    expect(
      payoutStatusFromStripeAccount({
        id: "acct_1",
        charges_enabled: true,
        payouts_enabled: true,
        details_submitted: true,
      }),
    ).toBe("active");
  });

  it("returns restricted when Stripe disabled the account", () => {
    expect(
      payoutStatusFromStripeAccount({
        id: "acct_1",
        charges_enabled: false,
        payouts_enabled: false,
        details_submitted: true,
        requirements: { disabled_reason: "requirements.past_due" },
      }),
    ).toBe("restricted");
  });

  it("returns pending when details submitted but payouts not enabled", () => {
    expect(
      payoutStatusFromStripeAccount({
        id: "acct_1",
        charges_enabled: false,
        payouts_enabled: false,
        details_submitted: true,
      }),
    ).toBe("pending");
  });
});

describe("canPublishPaidListing", () => {
  it("allows free listings without payout setup", () => {
    expect(canPublishPaidListing(0, "not_started")).toEqual({ ok: true });
  });

  it("blocks paid listings until payout is active", () => {
    const result = canPublishPaidListing(500, "pending");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("Connect Stripe");
    }
  });

  it("allows paid listings when payout is active", () => {
    expect(canPublishPaidListing(500, "active")).toEqual({ ok: true });
  });
});

describe("requiresPayoutSetup", () => {
  it("is false for free listings", () => {
    expect(requiresPayoutSetup(0)).toBe(false);
  });

  it("is true for paid listings", () => {
    expect(requiresPayoutSetup(100)).toBe(true);
  });
});
