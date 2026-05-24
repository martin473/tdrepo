import { describe, expect, it } from "vitest";

import {
  orderTotalCents,
  platformFeeCents,
  sellerNetCents,
} from "@/modules/payments/checkout.logic";

describe("platformFeeCents", () => {
  it("charges 15% platform fee", () => {
    expect(platformFeeCents(1000)).toBe(150);
    expect(sellerNetCents(1000)).toBe(850);
  });

  it("returns zero for free items", () => {
    expect(platformFeeCents(0)).toBe(0);
  });
});

describe("orderTotalCents", () => {
  it("sums line items", () => {
    expect(
      orderTotalCents([{ priceCents: 500 }, { priceCents: 1500 }]),
    ).toBe(2000);
  });
});
