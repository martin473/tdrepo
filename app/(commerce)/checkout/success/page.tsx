import Link from "next/link";

import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { findOrderById } from "@/modules/payments/order.repository";

type PageProps = {
  searchParams: Promise<{ order?: string }>;
};

export default async function CheckoutSuccessPage({ searchParams }: PageProps) {
  const { order: orderId } = await searchParams;
  const session = await auth();

  let status: string | null = null;
  if (orderId) {
    const order = await findOrderById(getDb(), orderId);
    status = order?.status ?? null;
  }

  return (
    <div className="mx-auto max-w-xl px-6 py-16 text-center">
      <h1 className="text-3xl font-bold">Thank you</h1>
      {status === "completed" || status === "paid" ? (
        <p className="mt-4 text-zinc-400">Your order is ready. Downloads are in your library.</p>
      ) : (
        <p className="mt-4 text-zinc-400">
          Payment received. Downloads appear in your library once processing completes.
        </p>
      )}
      {session?.user ? (
        <Link
          href="/library"
          className="mt-8 inline-block rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900"
        >
          Go to library
        </Link>
      ) : (
        <Link href="/login" className="mt-8 inline-block text-zinc-300 underline">
          Sign in to access downloads
        </Link>
      )}
      {orderId ? <p className="mt-4 text-xs text-zinc-600">Order {orderId}</p> : null}
    </div>
  );
}
