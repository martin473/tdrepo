import Link from "next/link";

import { checkoutAction, removeFromCartFormAction } from "@/app/(commerce)/actions";
import { auth } from "@/auth";
import { PayPalNote } from "@/components/commerce/paypal-note";
import { Button } from "@/components/ui/button";
import { cartSubtotalCents, groupCartBySeller } from "@/modules/commerce/cart.logic";
import { getCart, getGuestSessionId } from "@/modules/commerce/cart.service";

function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

type PageProps = {
  searchParams: Promise<{ checkoutError?: string }>;
};

export default async function CartPage({ searchParams }: PageProps) {
  const session = await auth();
  const { checkoutError } = await searchParams;
  const guestSessionId = await getGuestSessionId();
  const cart = await getCart(session?.user?.id, guestSessionId);
  const groups = groupCartBySeller(cart.items);
  const total = cartSubtotalCents(cart.items);

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-bold">Cart</h1>
        <p className="mt-6 text-zinc-400">
          Your cart is empty.{" "}
          <Link href="/browse" className="underline">
            Browse listings
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Cart</h1>
      <div className="mt-8 space-y-8">
        {groups.map((group) => (
          <section key={group.sellerId} className="space-y-3">
            <h2 className="text-sm font-medium text-zinc-400">
              Seller group · {formatPrice(group.subtotalCents)} subtotal
            </h2>
            <ul className="space-y-3">
              {group.items.map((item) => (
                <li
                  key={item.listingId}
                  className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-3"
                >
                  <div>
                    <Link
                      href={`/listings/${item.listingId}`}
                      className="font-medium hover:underline"
                    >
                      {item.title}
                    </Link>
                    <p className="text-sm text-zinc-400">{formatPrice(item.priceCents)}</p>
                  </div>
                  <form action={removeFromCartFormAction}>
                    <input type="hidden" name="listingId" value={item.listingId} />
                    <Button type="submit" variant="outline" size="sm">
                      Remove
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="border-t border-zinc-800 pt-6">
          <p className="text-lg font-semibold">Total: {formatPrice(total)}</p>
          <PayPalNote />
          {checkoutError ? <p className="mt-2 text-sm text-red-400">{checkoutError}</p> : null}
          {!session?.user ? (
            <p className="mt-2 text-sm text-zinc-500">
              <Link href="/login" className="underline">
                Sign in
              </Link>{" "}
              to checkout.
            </p>
          ) : (
            <form action={checkoutAction} className="mt-4">
              <Button type="submit">Checkout</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
