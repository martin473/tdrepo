import Link from "next/link";

import { signOutAction } from "@/app/(auth)/actions";
import { requireUser } from "@/lib/session";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-semibold">
              tdsite
            </Link>
            <nav className="flex gap-4 text-sm text-zinc-400">
              <Link href="/dashboard/listings" className="hover:text-zinc-100">
                My listings
              </Link>
              <Link href="/dashboard/selling" className="hover:text-zinc-100">
                Selling
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-zinc-400">{session.user.email}</span>
            <form action={signOutAction}>
              <button type="submit" className="text-zinc-300 underline">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
