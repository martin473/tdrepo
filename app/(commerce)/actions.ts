"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { requireUser } from "@/lib/session";
import {
  addListingToCart,
  CartError,
  clearCart,
  getCart,
  getGuestSessionId,
  mergeGuestCartIfNeeded,
  removeListingFromCart,
} from "@/modules/commerce/cart.service";
import { grantFreeListingDownload } from "@/modules/downloads/free-download.service";
import { CheckoutError, startCheckout } from "@/modules/payments/checkout.service";

async function cartContext() {
  const session = await auth();
  const guestSessionId = await getGuestSessionId();
  return { userId: session?.user?.id, guestSessionId };
}

export async function addToCartAction(listingId: string) {
  const { userId, guestSessionId } = await cartContext();
  try {
    await addListingToCart(listingId, userId, guestSessionId);
  } catch (error) {
    if (error instanceof CartError) {
      return { error: error.message };
    }
    throw error;
  }
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addToCartAndRedirectAction(formData: FormData) {
  const listingId = String(formData.get("listingId") ?? "");
  const result = await addToCartAction(listingId);
  if (result?.error) {
    redirect(`/listings/${listingId}?cartError=${encodeURIComponent(result.error)}`);
  }
  redirect("/cart");
}

export async function removeFromCartAction(listingId: string) {
  const { userId, guestSessionId } = await cartContext();
  await removeListingFromCart(listingId, userId, guestSessionId);
  revalidatePath("/cart");
  revalidatePath("/", "layout");
}

export async function removeFromCartFormAction(formData: FormData) {
  const listingId = String(formData.get("listingId") ?? "");
  await removeFromCartAction(listingId);
}

export async function checkoutAction() {
  const session = await requireUser();
  await mergeGuestCartIfNeeded(session.user.id);
  const guestSessionId = await getGuestSessionId();
  const cart = await getCart(session.user.id, guestSessionId);

  try {
    const result = await startCheckout(session.user.id, cart.items);

    await clearCart(session.user.id, guestSessionId);
    revalidatePath("/cart");
    revalidatePath("/", "layout");

    if (result.type === "free") {
      redirect(`/checkout/success?order=${result.orderId}`);
    }

    redirect(result.url);
  } catch (error) {
    if (error instanceof CheckoutError) {
      redirect(`/cart?checkoutError=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
}

export async function freeDownloadAction(formData: FormData) {
  const session = await requireUser();
  const listingId = String(formData.get("listingId") ?? "");
  const result = await grantFreeListingDownload(session.user.id, listingId);
  redirect(`/api/downloads/purchase/${result.purchaseId}`);
}
