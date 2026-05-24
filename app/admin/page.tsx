import { count, eq } from "drizzle-orm";

import { listings, users } from "@/db/schema";
import { getDb } from "@/lib/db";

export default async function AdminPage() {
  const db = getDb();

  const [[userCount], [listingCount]] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(listings).where(eq(listings.status, "published")),
  ]);

  return (
    <div>
      <h1 className="text-3xl font-bold">Admin overview</h1>
      <p className="mt-2 text-zinc-400">Platform metrics and moderation tools.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-6">
          <p className="text-sm text-zinc-500">Total users</p>
          <p className="mt-2 text-3xl font-semibold">{userCount?.value ?? 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-6">
          <p className="text-sm text-zinc-500">Published listings</p>
          <p className="mt-2 text-3xl font-semibold">{listingCount?.value ?? 0}</p>
        </div>
      </div>
    </div>
  );
}
