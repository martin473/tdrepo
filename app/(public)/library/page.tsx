import Link from "next/link";

import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { listBuyerPurchases } from "@/modules/payments/order.repository";

function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default async function LibraryPage() {
  const session = await requireUser();
  const purchases = await listBuyerPurchases(getDb(), session.user.id);

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Library</h1>
      <p className="mt-2 text-sm text-zinc-400">Your purchased and free downloads.</p>
      {purchases.length === 0 ? (
        <p className="mt-8 text-zinc-500">
          No downloads yet.{" "}
          <Link href="/browse" className="underline">
            Browse listings
          </Link>
        </p>
      ) : (
        <ul className="mt-8 space-y-3">
          {purchases.map((purchase) => (
            <li
              key={purchase.id}
              className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-3"
            >
              <div>
                <Link href={`/listings/${purchase.listingId}`} className="font-medium hover:underline">
                  {purchase.listing.title}
                </Link>
                <p className="text-sm text-zinc-400">{formatPrice(purchase.pricePaidCents)}</p>
              </div>
              <Link
                href={`/api/downloads/purchase/${purchase.id}`}
                className="rounded-md border border-zinc-700 px-3 py-1.5 text-sm hover:border-zinc-500"
              >
                Download
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
