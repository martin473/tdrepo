import Link from "next/link";

const legalLinks = [
  { href: "/faq", label: "FAQ" },
  { href: "/pricing", label: "Pricing" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refund", label: "Refunds" },
  { href: "/dmca", label: "DMCA" },
];

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-800 px-6 py-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-500">© {new Date().getFullYear()} tdsite</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-400">
          {legalLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-zinc-100">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
