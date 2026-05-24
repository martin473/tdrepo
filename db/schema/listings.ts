import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "@/db/schema/users";

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "pending_review",
  "published",
  "unlisted",
  "unpublished",
  "archived",
  "removed",
]);

export const scanStatusEnum = pgEnum("scan_status", [
  "pending",
  "scanning",
  "clean",
  "infected",
  "failed",
]);

export const previewTypeEnum = pgEnum("preview_type", ["image", "video_embed"]);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("categories_slug_idx").on(table.slug)],
);

export const listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    priceCents: integer("price_cents").notNull().default(0),
    status: listingStatusEnum("status").notNull().default("draft"),
    tdVersion: text("td_version"),
    visibility: text("visibility").notNull().default("draft"),
    searchVector: text("search_vector"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("listings_seller_slug_idx").on(table.sellerId, table.slug),
    index("listings_status_idx").on(table.status),
    index("listings_price_idx").on(table.priceCents),
    index("listings_category_idx").on(table.categoryId),
    index("listings_search_vector_idx").on(table.searchVector),
  ],
);

export const listingFiles = pgTable(
  "listing_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    r2Key: text("r2_key").notNull(),
    filename: text("filename").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    version: integer("version").notNull().default(1),
    scanStatus: scanStatusEnum("scan_status").notNull().default("pending"),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("listing_files_listing_id_idx").on(table.listingId)],
);

export const listingPreviews = pgTable(
  "listing_previews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    type: previewTypeEnum("type").notNull(),
    r2Key: text("r2_key"),
    embedUrl: text("embed_url"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("listing_previews_listing_id_idx").on(table.listingId)],
);

export const systemRequirements = pgTable("system_requirements", {
  listingId: uuid("listing_id")
    .primaryKey()
    .references(() => listings.id, { onDelete: "cascade" }),
  os: text("os").array().notNull().default([]),
  ramMinGb: integer("ram_min_gb"),
  gpu: text("gpu"),
  cpu: text("cpu"),
  externals: text("externals").array().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("tags_slug_idx").on(table.slug)],
);

export const listingTags = pgTable(
  "listing_tags",
  {
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.listingId, table.tagId] }),
    index("listing_tags_tag_id_idx").on(table.tagId),
  ],
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  listings: many(listings),
}));

export const listingsRelations = relations(listings, ({ one, many }) => ({
  seller: one(users, { fields: [listings.sellerId], references: [users.id] }),
  category: one(categories, { fields: [listings.categoryId], references: [categories.id] }),
  files: many(listingFiles),
  previews: many(listingPreviews),
  systemRequirements: one(systemRequirements),
  listingTags: many(listingTags),
}));

export const listingFilesRelations = relations(listingFiles, ({ one }) => ({
  listing: one(listings, { fields: [listingFiles.listingId], references: [listings.id] }),
}));

export const listingPreviewsRelations = relations(listingPreviews, ({ one }) => ({
  listing: one(listings, { fields: [listingPreviews.listingId], references: [listings.id] }),
}));

export const systemRequirementsRelations = relations(systemRequirements, ({ one }) => ({
  listing: one(listings, {
    fields: [systemRequirements.listingId],
    references: [listings.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  listingTags: many(listingTags),
}));

export const listingTagsRelations = relations(listingTags, ({ one }) => ({
  listing: one(listings, { fields: [listingTags.listingId], references: [listings.id] }),
  tag: one(tags, { fields: [listingTags.tagId], references: [tags.id] }),
}));
