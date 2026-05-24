import type { Cart, CartItem } from "@/modules/commerce/schemas";

export type SellerGroup = {
  sellerId: string;
  items: CartItem[];
  subtotalCents: number;
};

export function cartSubtotalCents(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.priceCents, 0);
}

export function groupCartBySeller(items: CartItem[]): SellerGroup[] {
  const map = new Map<string, CartItem[]>();
  for (const item of items) {
    const list = map.get(item.sellerId) ?? [];
    list.push(item);
    map.set(item.sellerId, list);
  }

  return Array.from(map.entries()).map(([sellerId, sellerItems]) => ({
    sellerId,
    items: sellerItems,
    subtotalCents: cartSubtotalCents(sellerItems),
  }));
}

export function mergeCartItems(existing: CartItem[], incoming: CartItem[]): CartItem[] {
  const byListing = new Map<string, CartItem>();
  for (const item of existing) {
    byListing.set(item.listingId, item);
  }
  for (const item of incoming) {
    if (!byListing.has(item.listingId)) {
      byListing.set(item.listingId, item);
    }
  }
  return Array.from(byListing.values());
}

export function addCartItem(cart: Cart, item: CartItem): Cart {
  const without = cart.items.filter((i) => i.listingId !== item.listingId);
  return {
    items: [...without, item],
    updatedAt: new Date().toISOString(),
  };
}

export function removeCartItem(cart: Cart, listingId: string): Cart {
  return {
    items: cart.items.filter((i) => i.listingId !== listingId),
    updatedAt: new Date().toISOString(),
  };
}

export function emptyCart(): Cart {
  return { items: [], updatedAt: new Date().toISOString() };
}

export type PublishedListingSnapshot = {
  id: string;
  sellerId: string;
  title: string;
  priceCents: number;
  status: string;
};

/** Drop unpublished/changed listings; refresh price/title from DB. */
export function reconcileCartItems(
  cartItems: CartItem[],
  published: PublishedListingSnapshot[],
): { cart: CartItem[]; removedListingIds: string[] } {
  const pubMap = new Map(published.map((p) => [p.id, p]));
  const next: CartItem[] = [];
  const removed: string[] = [];

  for (const item of cartItems) {
    const live = pubMap.get(item.listingId);
    if (!live || live.status !== "published") {
      removed.push(item.listingId);
      continue;
    }
    next.push({
      ...item,
      sellerId: live.sellerId,
      title: live.title,
      priceCents: live.priceCents,
    });
  }

  return { cart: next, removedListingIds: removed };
}
