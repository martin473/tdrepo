import Link from "next/link";

import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { listBuyerOrders } from "@/modules/payments/order.repository";

function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default async function OrdersPage() {
  const session = await requireUser();
  const orders = await listBuyerOrders(getDb(), session.user.id);

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Orders</h1>
      {orders.length === 0 ? (
        <p className="mt-8 text-zinc-500">No orders yet.</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-lg border border-zinc-800 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{formatPrice(order.totalCents)}</p>
                  <p className="text-xs text-zinc-500">
                    {order.createdAt.toLocaleDateString()} · {order.status}
                  </p>
                </div>
                <Link href="/library" className="text-sm underline text-zinc-400">
                  Library
                </Link>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-zinc-400">
                {order.lineItems.map((item) => (
                  <li key={item.id}>{item.listing.title}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
