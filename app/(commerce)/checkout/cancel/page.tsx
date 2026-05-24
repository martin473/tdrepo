import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-16 text-center">
      <h1 className="text-3xl font-bold">Checkout cancelled</h1>
      <p className="mt-4 text-zinc-400">Your cart was not charged.</p>
      <Link href="/cart" className="mt-8 inline-block text-zinc-300 underline">
        Return to cart
      </Link>
    </div>
  );
}
