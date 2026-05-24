import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">TouchDesigner marketplace</h1>
      <p className="mt-4 max-w-2xl text-lg text-zinc-400">
        Buy and sell .tox, .toe, and project bundles from TouchDesigner artists.
      </p>
      <div className="mt-8 flex gap-4">
        <Link
          href="/browse"
          className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white"
        >
          Browse listings
        </Link>
        <Link
          href="/register"
          className="rounded-md border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-100 hover:border-zinc-500"
        >
          Start selling
        </Link>
      </div>
    </div>
  );
}
