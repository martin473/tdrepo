import { randomUUID } from "node:crypto";

import { inArray, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { listings } from "@/db/schema";
import { getDb } from "@/lib/db";
import { delKey, getJson, setJson } from "@/lib/redis";
import {
  addCartItem,
  emptyCart,
  mergeCartItems,
  reconcileCartItems,
  removeCartItem,
} from "@/modules/commerce/cart.logic";
import {
  type Cart,
  type CartItem,
  CART_SESSION_COOKIE,
  CART_TTL_SECONDS,
  cartSessionKey,
  cartUserKey,
  cartSchema,
} from "@/modules/commerce/schemas";

export class CartError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_FOUND" | "UNAVAILABLE" | "OWN_LISTING",
  ) {
    super(message);
    this.name = "CartError";
  }
}

async function loadCart(key: string): Promise<Cart> {
  const raw = await getJson<unknown>(key);
  if (!raw) return emptyCart();
  const parsed = cartSchema.safeParse(raw);
  return parsed.success ? parsed.data : emptyCart();
}

async function saveCart(key: string, cart: Cart): Promise<void> {
  await setJson(key, cart, CART_TTL_SECONDS);
}

export async function getGuestSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(CART_SESSION_COOKIE)?.value ?? null;
}

export async function ensureGuestSessionId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(CART_SESSION_COOKIE)?.value;
  if (existing) return existing;

  const id = randomUUID();
  store.set(CART_SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: CART_TTL_SECONDS,
    path: "/",
  });
  return id;
}

export function resolveCartKey(userId?: string | null, guestSessionId?: string | null): string {
  if (userId) return cartUserKey(userId);
  if (guestSessionId) return cartSessionKey(guestSessionId);
  throw new Error("Cart requires user or guest session");
}

export async function clearGuestCartCookie(): Promise<void> {
  const store = await cookies();
  store.delete(CART_SESSION_COOKIE);
}

export async function mergeGuestCartIntoUser(
  guestSessionId: string,
  userId: string,
): Promise<void> {
  const guestKey = cartSessionKey(guestSessionId);
  const userKey = cartUserKey(userId);

  const guestCart = await loadCart(guestKey);
  if (guestCart.items.length === 0) return;

  const userCart = await loadCart(userKey);
  const merged = {
    items: mergeCartItems(userCart.items, guestCart.items),
    updatedAt: new Date().toISOString(),
  };

  await saveCart(userKey, merged);
  await delKey(guestKey);
}

/** Call from Server Actions / Route Handlers only — merges Redis cart and clears guest cookie. */
export async function mergeGuestCartIfNeeded(userId: string): Promise<void> {
  const guestSessionId = await getGuestSessionId();
  if (!guestSessionId) return;

  await mergeGuestCartIntoUser(guestSessionId, userId);
  await clearGuestCartCookie();
}

export async function getCart(userId?: string | null, guestSessionId?: string | null) {
  if (userId) {
    const key = cartUserKey(userId);
    let cart = await loadCart(key);
    cart = await revalidateCart(cart);
    await saveCart(key, cart);
    return cart;
  }

  if (!guestSessionId) {
    return emptyCart();
  }

  const key = cartSessionKey(guestSessionId);
  let cart = await loadCart(key);
  cart = await revalidateCart(cart);
  await saveCart(key, cart);
  return cart;
}

export async function revalidateCart(cart: Cart): Promise<Cart> {
  if (cart.items.length === 0) return cart;

  const db = getDb();
  const ids = cart.items.map((i) => i.listingId);
  const rows = await db
    .select({
      id: listings.id,
      sellerId: listings.sellerId,
      title: listings.title,
      priceCents: listings.priceCents,
      status: listings.status,
    })
    .from(listings)
    .where(inArray(listings.id, ids));

  const { cart: items } = reconcileCartItems(cart.items, rows);
  return { items, updatedAt: new Date().toISOString() };
}

export async function addListingToCart(
  listingId: string,
  userId?: string | null,
  guestSessionId?: string | null,
) {
  const db = getDb();
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
  });

  if (!listing || listing.status !== "published") {
    throw new CartError("Listing is not available", "UNAVAILABLE");
  }

  if (userId && listing.sellerId === userId) {
    throw new CartError("You cannot buy your own listing", "OWN_LISTING");
  }

  if (userId && guestSessionId) {
    await mergeGuestCartIntoUser(guestSessionId, userId);
    await clearGuestCartCookie();
    guestSessionId = null;
  }

  const sessionId = guestSessionId ?? (userId ? null : await ensureGuestSessionId());
  const key = resolveCartKey(userId, sessionId);

  const cart = await loadCart(key);
  const item: CartItem = {
    listingId: listing.id,
    sellerId: listing.sellerId,
    title: listing.title,
    priceCents: listing.priceCents,
    addedAt: new Date().toISOString(),
  };

  const next = addCartItem(cart, item);
  await saveCart(key, next);
  return next;
}

export async function removeListingFromCart(
  listingId: string,
  userId?: string | null,
  guestSessionId?: string | null,
) {
  const sessionId =
    guestSessionId ?? (userId ? null : (await getGuestSessionId()) ?? (await ensureGuestSessionId()));
  const key = resolveCartKey(userId, sessionId);

  const cart = await loadCart(key);
  const next = removeCartItem(cart, listingId);
  await saveCart(key, next);
  return next;
}

export async function getCartItemCount(userId?: string | null, guestSessionId?: string | null) {
  if (!userId && !guestSessionId) return 0;
  try {
    const cart = await getCart(userId, guestSessionId);
    return cart.items.length;
  } catch {
    return 0;
  }
}

export async function clearCart(userId?: string | null, guestSessionId?: string | null) {
  const sessionId =
    guestSessionId ?? (userId ? null : (await getGuestSessionId()) ?? (await ensureGuestSessionId()));
  const key = resolveCartKey(userId, sessionId);
  await saveCart(key, emptyCart());
}
