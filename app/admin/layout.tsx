import Link from "next/link";

import { requireAdmin } from "@/lib/admin";

const navLinks = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/users", label: "Users" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-semibold">
              tdsite
            </Link>
            <span className="rounded bg-red-950 px-2 py-0.5 text-xs font-medium text-red-300">
              Admin
            </span>
            <nav className="flex gap-4 text-sm text-zinc-400">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} className="hover:text-zinc-100">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-100">
            Exit admin
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
