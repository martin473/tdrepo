import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { mergeGuestCartIfNeeded } from "@/modules/commerce/cart.service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  await mergeGuestCartIfNeeded(session.user.id);
  redirect("/cart");
}
