import { describe, expect, it } from "vitest";

import {
  addCartItem,
  cartSubtotalCents,
  groupCartBySeller,
  mergeCartItems,
  reconcileCartItems,
  removeCartItem,
} from "@/modules/commerce/cart.logic";
import type { CartItem } from "@/modules/commerce/schemas";

const item = (overrides: Partial<CartItem> = {}): CartItem => ({
  listingId: "00000000-0000-0000-0000-000000000001",
  sellerId: "00000000-0000-0000-0000-000000000010",
  title: "Audio Pack",
  priceCents: 1500,
  addedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

describe("cartSubtotalCents", () => {
  it("sums item prices", () => {
    expect(
      cartSubtotalCents([
        item({ priceCents: 1000 }),
        item({ listingId: "00000000-0000-0000-0000-000000000002", priceCents: 500 }),
      ]),
    ).toBe(1500);
  });
});

describe("groupCartBySeller", () => {
  it("groups items and subtotals per seller", () => {
    const groups = groupCartBySeller([
      item({ sellerId: "a", priceCents: 1000 }),
      item({
        listingId: "00000000-0000-0000-0000-000000000002",
        sellerId: "a",
        priceCents: 2000,
      }),
      item({
        listingId: "00000000-0000-0000-0000-000000000003",
        sellerId: "b",
        priceCents: 500,
      }),
    ]);

    expect(groups).toHaveLength(2);
    const groupA = groups.find((g) => g.sellerId === "a");
    expect(groupA?.items).toHaveLength(2);
    expect(groupA?.subtotalCents).toBe(3000);
  });
});

describe("mergeCartItems", () => {
  it("dedupes by listing id, keeping first occurrence", () => {
    const existing = [item({ title: "First" })];
    const incoming = [
      item({ title: "Duplicate" }),
      item({
        listingId: "00000000-0000-0000-0000-000000000002",
        title: "New",
      }),
    ];

    const merged = mergeCartItems(existing, incoming);
    expect(merged).toHaveLength(2);
    expect(merged.find((i) => i.listingId === item().listingId)?.title).toBe("First");
  });
});

describe("addCartItem", () => {
  it("replaces an existing line for the same listing", () => {
    const cart = { items: [item({ title: "Old" })], updatedAt: "2026-01-01T00:00:00.000Z" };
    const next = addCartItem(cart, item({ title: "New", priceCents: 2000 }));

    expect(next.items).toHaveLength(1);
    expect(next.items[0]?.title).toBe("New");
    expect(next.items[0]?.priceCents).toBe(2000);
  });
});

describe("removeCartItem", () => {
  it("removes a listing from the cart", () => {
    const cart = {
      items: [item(), item({ listingId: "00000000-0000-0000-0000-000000000002" })],
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const next = removeCartItem(cart, item().listingId);
    expect(next.items).toHaveLength(1);
    expect(next.items[0]?.listingId).toBe("00000000-0000-0000-0000-000000000002");
  });
});

describe("reconcileCartItems", () => {
  it("drops unpublished listings and refreshes live data", () => {
    const cartItems = [
      item({ title: "Stale", priceCents: 1000 }),
      item({
        listingId: "00000000-0000-0000-0000-000000000002",
        title: "Gone",
      }),
    ];

    const { cart, removedListingIds } = reconcileCartItems(cartItems, [
      {
        id: item().listingId,
        sellerId: item().sellerId,
        title: "Fresh",
        priceCents: 1200,
        status: "published",
      },
    ]);

    expect(cart).toHaveLength(1);
    expect(cart[0]?.title).toBe("Fresh");
    expect(cart[0]?.priceCents).toBe(1200);
    expect(removedListingIds).toEqual(["00000000-0000-0000-0000-000000000002"]);
  });
});
