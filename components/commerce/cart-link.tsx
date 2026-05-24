import Link from "next/link";

import { auth } from "@/auth";
import { getCartItemCount, getGuestSessionId } from "@/modules/commerce/cart.service";

export async function CartLink() {
  const session = await auth();
  const guestSessionId = await getGuestSessionId();
  const count = await getCartItemCount(session?.user?.id, guestSessionId);

  return (
    <Link href="/cart" className="text-zinc-400 hover:text-white">
      Cart{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
