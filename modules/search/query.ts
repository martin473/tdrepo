import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { categories, listingTags, listings, systemRequirements, tags, users } from "@/db/schema";
import type { Db } from "@/lib/db";
import { loadFirstPreviewsForListings } from "@/modules/previews/repository";
import type { PublicPreviewSummary } from "@/modules/previews/summary";
import type { BrowseParams } from "@/modules/search/schemas";

export type PublicListingRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  priceCents: number;
  tdVersion: string | null;
  createdAt: Date;
  category: { slug: string; name: string } | null;
  seller: { username: string; name: string | null };
  tags: { slug: string; name: string }[];
  preview: PublicPreviewSummary | null;
};

function publishedOnly(): SQL {
  return eq(listings.status, "published");
}

export async function searchPublishedListings(
  db: Db,
  params: BrowseParams,
  limit = 48,
): Promise<PublicListingRow[]> {
  const conditions: SQL[] = [publishedOnly()];

  if (params.q?.trim()) {
    const term = `%${params.q.trim().toLowerCase()}%`;
    conditions.push(
      or(
        ilike(listings.title, term),
        ilike(listings.description, term),
        ilike(listings.searchVector, term),
      )!,
    );
  }

  if (params.category) {
    conditions.push(eq(categories.slug, params.category));
  }

  if (params.free === "true") {
    conditions.push(eq(listings.priceCents, 0));
  } else if (params.free === "false") {
    conditions.push(sql`${listings.priceCents} > 0`);
  }

  if (params.minPrice !== undefined) {
    conditions.push(gte(listings.priceCents, params.minPrice));
  }
  if (params.maxPrice !== undefined) {
    conditions.push(lte(listings.priceCents, params.maxPrice));
  }

  let tagListingIds: string[] | null = null;
  if (params.tag) {
    const tagRows = await db
      .select({ listingId: listingTags.listingId })
      .from(listingTags)
      .innerJoin(tags, eq(listingTags.tagId, tags.id))
      .where(eq(tags.slug, params.tag));
    tagListingIds = tagRows.map((r) => r.listingId);
    if (tagListingIds.length === 0) return [];
    conditions.push(inArray(listings.id, tagListingIds));
  }

  const orderBy =
    params.sort === "price_asc"
      ? asc(listings.priceCents)
      : params.sort === "price_desc"
        ? desc(listings.priceCents)
        : params.sort === "title"
          ? asc(listings.title)
          : desc(listings.createdAt);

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
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(limit);

  const listingIds = rows.map((r) => r.id);
  if (listingIds.length === 0) return [];

  const tagMap = await loadTagsForListings(db, listingIds);
  const previewMap = await loadFirstPreviewsForListings(db, listingIds);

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

async function loadTagsForListings(db: Db, listingIds: string[]) {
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

export async function getPublishedListingById(db: Db, id: string) {
  const [row] = await db
    .select({
      id: listings.id,
      slug: listings.slug,
      title: listings.title,
      description: listings.description,
      priceCents: listings.priceCents,
      tdVersion: listings.tdVersion,
      createdAt: listings.createdAt,
      status: listings.status,
      categorySlug: categories.slug,
      categoryName: categories.name,
      sellerId: listings.sellerId,
      sellerUsername: users.username,
      sellerName: users.name,
    })
    .from(listings)
    .innerJoin(users, eq(listings.sellerId, users.id))
    .leftJoin(categories, eq(listings.categoryId, categories.id))
    .where(and(eq(listings.id, id), publishedOnly()))
    .limit(1);

  if (!row) return null;

  const tagMap = await loadTagsForListings(db, [id]);
  const sysReq = await db.query.systemRequirements.findFirst({
    where: eq(systemRequirements.listingId, id),
  });

  return {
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
    sellerId: row.sellerId,
    seller: { username: row.sellerUsername, name: row.sellerName },
    tags: tagMap.get(id) ?? [],
    systemRequirements: sysReq ?? null,
  };
}

export async function countPublishedListings(db: Db, params: BrowseParams): Promise<number> {
  const results = await searchPublishedListings(db, params, 10_000);
  return results.length;
}
