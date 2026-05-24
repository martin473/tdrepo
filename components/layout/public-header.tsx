import Link from "next/link";

import { auth } from "@/auth";
import { CartLink } from "@/components/commerce/cart-link";

export async function PublicHeader() {
  const session = await auth();

  return (
    <header className="border-b border-zinc-800 px-6 py-4">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          tdsite
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/browse" className="text-zinc-400 hover:text-white">
            Browse
          </Link>
          <CartLink />
          {session?.user ? (
            <>
              <Link href="/library" className="text-zinc-400 hover:text-white">
                Library
              </Link>
              <Link href="/orders" className="text-zinc-400 hover:text-white">
                Orders
              </Link>
              <Link href="/dashboard/listings" className="text-zinc-300 hover:text-white">
                Dashboard
              </Link>
              <span className="text-zinc-500">{session.user.email}</span>
            </>
          ) : (
            <>
              <Link href="/login" className="text-zinc-400 hover:text-white">
                Sign in
              </Link>
              <Link href="/register" className="text-zinc-100 underline">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
