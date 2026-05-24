import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { categories, listingTags, listings, tags, users } from "@/db/schema";
import { getDb } from "@/lib/db";
import { loadFirstPreviewsForListings } from "@/modules/previews/repository";
import type { PublicListingRow } from "@/modules/search/query";

export type PublicProfile = {
  id: string;
  username: string;
  name: string | null;
  bio: string | null;
  image: string | null;
  role: "buyer" | "seller" | "moderator" | "admin";
  createdAt: Date;
};

async function loadTagsForListings(listingIds: string[]) {
  if (listingIds.length === 0) return new Map<string, { slug: string; name: string }[]>();

  const db = getDb();
  const rows = await db
    .select({
      listingId: listingTags.listingId,
      slug: tags.slug,
      name: tags.name,
    })
    .from(listingTags)
    .innerJoin(tags, eq(listingTags.tagId, tags.id))
    .where(inArray(listingTags.listingId, listingIds));

  const map = new Map<string, { slug: string; name: string }[]>();
  for (const row of rows) {
    const list = map.get(row.listingId) ?? [];
    list.push({ slug: row.slug, name: row.name });
    map.set(row.listingId, list);
  }
  return map;
}

export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  const db = getDb();
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      bio: users.bio,
      image: users.image,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(sql`lower(${users.username}) = ${username.toLowerCase()}`)
    .limit(1);

  return user ?? null;
}

export async function getShopListings(username: string): Promise<PublicListingRow[]> {
  const profile = await getPublicProfile(username);
  if (!profile) return [];

  const db = getDb();
  const rows = await db
    .select({
      id: listings.id,
      slug: listings.slug,
      title: listings.title,
      description: listings.description,
      priceCents: listings.priceCents,
      tdVersion: listings.tdVersion,
      createdAt: listings.createdAt,
      categorySlug: categories.slug,
      categoryName: categories.name,
      sellerUsername: users.username,
      sellerName: users.name,
    })
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .where(and(eq(listings.sellerId, profile.id), eq(listings.status, "published")))
    .orderBy(desc(listings.createdAt));

  const listingIds = rows.map((r) => r.id);
  const tagMap = await loadTagsForListings(listingIds);
  const previewMap = await loadFirstPreviewsForListings(getDb(), listingIds);

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    priceCents: row.priceCents,
    tdVersion: row.tdVersion,
    createdAt: row.createdAt,
    category:
      row.categorySlug && row.categoryName
        ? { slug: row.categorySlug, name: row.categoryName }
        : null,
    seller: { username: row.sellerUsername, name: row.sellerName },
    tags: tagMap.get(row.id) ?? [],
    preview: previewMap.get(row.id) ?? null,
  }));
}
