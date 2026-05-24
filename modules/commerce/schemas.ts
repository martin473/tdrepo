import { z } from "zod";

export const cartItemSchema = z.object({
  listingId: z.string().uuid(),
  sellerId: z.string().uuid(),
  title: z.string(),
  priceCents: z.number().int().min(0),
  addedAt: z.string().datetime(),
});

export const cartSchema = z.object({
  items: z.array(cartItemSchema),
  updatedAt: z.string().datetime(),
});

export type CartItem = z.infer<typeof cartItemSchema>;
export type Cart = z.infer<typeof cartSchema>;

export const CART_TTL_SECONDS = 7 * 24 * 60 * 60;
export const CART_SESSION_COOKIE = "tdsite_cart_session";

export function cartUserKey(userId: string): string {
  return `cart:user:${userId}`;
}

export function cartSessionKey(sessionId: string): string {
  return `cart:session:${sessionId}`;
}
