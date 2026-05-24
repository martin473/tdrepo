import { and, desc, eq, ne } from "drizzle-orm";
import slugify from "@sindresorhus/slugify";

import { categories, listingTags, listings, tags } from "@/db/schema";
import type { Db } from "@/lib/db";
import { buildSearchVector } from "@/modules/search/schemas";

export async function findListingById(db: Db, id: string, sellerId: string) {
  return db.query.listings.findFirst({
    where: and(eq(listings.id, id), eq(listings.sellerId, sellerId)),
    with: {
      listingTags: { with: { tag: true } },
      category: true,
    },
  });
}

export async function listSellerListings(db: Db, sellerId: string) {
  return db.query.listings.findMany({
    where: eq(listings.sellerId, sellerId),
    orderBy: [desc(listings.updatedAt)],
    with: { category: true },
  });
}

export async function createListing(
  db: Db,
  sellerId: string,
  data: {
    title: string;
    slug: string;
    description: string;
    priceCents: number;
    categoryId?: string | null;
    tdVersion?: string | null;
  },
) {
  const [listing] = await db
    .insert(listings)
    .values({
      sellerId,
      slug: data.slug,
      title: data.title,
      description: data.description,
      priceCents: data.priceCents,
      categoryId: data.categoryId ?? null,
      tdVersion: data.tdVersion ?? null,
      status: "draft",
      visibility: "draft",
    })
    .returning();

  return listing;
}

export async function updateListing(
  db: Db,
  listingId: string,
  sellerId: string,
  data: Partial<{
    title: string;
    slug: string;
    description: string;
    priceCents: number;
    categoryId: string | null;
    tdVersion: string | null;
    status: typeof listings.$inferSelect.status;
    visibility: string;
  }>,
) {
  const [listing] = await db
    .update(listings)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(listings.id, listingId), eq(listings.sellerId, sellerId)))
    .returning();

  return listing ?? null;
}

export async function upsertListingTags(db: Db, listingId: string, tagSlugs: string[]) {
  await db.delete(listingTags).where(eq(listingTags.listingId, listingId));

  if (tagSlugs.length === 0) return;

  const tagRows = await Promise.all(
    tagSlugs.map(async (slug) => {
      const name = slug.replace(/-/g, " ");
      const [row] = await db
        .insert(tags)
        .values({ slug, name })
        .onConflictDoUpdate({
          target: tags.slug,
          set: { name },
        })
        .returning();
      return row;
    }),
  );

  await db.insert(listingTags).values(
    tagRows.map((tag) => ({
      listingId,
      tagId: tag.id,
    })),
  );
}

export function buildListingSlug(title: string): string {
  return slugify(title, { lowercase: true, separator: "-" }).slice(0, 80) || "listing";
}

export async function ensureUniqueListingSlug(
  db: Db,
  sellerId: string,
  baseSlug: string,
  excludeListingId?: string,
): Promise<string> {
  let slug = baseSlug;
  let suffix = 2;

  while (true) {
    const conditions = [eq(listings.sellerId, sellerId), eq(listings.slug, slug)];
    if (excludeListingId) {
      conditions.push(ne(listings.id, excludeListingId));
    }

    const existing = await db.query.listings.findFirst({
      where: and(...conditions),
    });

    if (!existing) return slug;

    const next = `${baseSlug}-${suffix}`;
    slug = next.slice(0, 80);
    suffix += 1;

    if (suffix > 100) {
      return `${baseSlug.slice(0, 71)}-${crypto.randomUUID().slice(0, 8)}`;
    }
  }
}

export async function listCategories(db: Db) {
  return db.query.categories.findMany({
    orderBy: (categories, { asc }) => [asc(categories.sortOrder)],
  });
}

export async function refreshListingSearchVector(db: Db, listingId: string) {
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
    with: {
      listingTags: { with: { tag: true } },
      seller: true,
    },
  });
  if (!listing) return;

  const tagSlugs = listing.listingTags.map((lt) => lt.tag.slug);
  const vector = buildSearchVector({
    title: listing.title,
    description: listing.description,
    tags: tagSlugs,
    sellerUsername: listing.seller.username,
  });

  await db.update(listings).set({ searchVector: vector }).where(eq(listings.id, listingId));
}
