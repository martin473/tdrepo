import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicProfile } from "@/modules/profiles/service";

type PageProps = {
  params: Promise<{ username: string }>;
};

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const profile = await getPublicProfile(username);

  if (!profile) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-8">
        <h1 className="text-3xl font-bold">@{profile.username}</h1>
        {profile.name ? <p className="mt-1 text-lg text-zinc-300">{profile.name}</p> : null}
        <p className="mt-4 text-zinc-400">
          {profile.bio?.trim() || "This creator has not added a bio yet."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/shop/${profile.username}`}
            className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white"
          >
            View shop
          </Link>
          <Link
            href="/browse"
            className="rounded-md border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-100 hover:border-zinc-500"
          >
            Browse marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}
