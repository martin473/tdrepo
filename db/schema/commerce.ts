import { relations } from "drizzle-orm";
import { index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { listings } from "@/db/schema/listings";
import { users } from "@/db/schema/users";

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "completed",
  "failed",
  "refunded",
  "disputed",
]);

export const lineItemStatusEnum = pgEnum("line_item_status", [
  "pending",
  "paid",
  "refunded",
  "disputed",
]);

export const grantStatusEnum = pgEnum("grant_status", ["active", "revoked"]);

export const paymentProviderEnum = pgEnum("payment_provider", ["stripe", "paypal"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    buyerId: uuid("buyer_id").references(() => users.id, { onDelete: "set null" }),
    guestEmail: text("guest_email"),
    status: orderStatusEnum("status").notNull().default("pending_payment"),
    totalCents: integer("total_cents").notNull().default(0),
    stripeCheckoutSessionId: text("stripe_checkout_session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("orders_buyer_id_idx").on(table.buyerId),
    uniqueIndex("orders_stripe_session_idx").on(table.stripeCheckoutSessionId),
  ],
);

export const orderLineItems = pgTable(
  "order_line_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "restrict" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    priceCents: integer("price_cents").notNull(),
    platformFeeCents: integer("platform_fee_cents").notNull().default(0),
    status: lineItemStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("order_line_items_order_id_idx").on(table.orderId),
    index("order_line_items_seller_id_idx").on(table.sellerId),
  ],
);

export const purchases = pgTable(
  "purchases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    buyerId: uuid("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "restrict" }),
    orderLineItemId: uuid("order_line_item_id")
      .notNull()
      .references(() => orderLineItems.id, { onDelete: "restrict" }),
    pricePaidCents: integer("price_paid_cents").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("purchases_buyer_id_idx").on(table.buyerId),
    index("purchases_listing_id_idx").on(table.listingId),
    uniqueIndex("purchases_line_item_idx").on(table.orderLineItemId),
  ],
);

export const downloadGrants = pgTable(
  "download_grants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purchaseId: uuid("purchase_id")
      .notNull()
      .references(() => purchases.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    status: grantStatusEnum("status").notNull().default("active"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("download_grants_purchase_id_idx").on(table.purchaseId),
    uniqueIndex("download_grants_token_hash_idx").on(table.tokenHash),
  ],
);

export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: paymentProviderEnum("provider").notNull(),
    eventId: text("event_id").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("payment_events_provider_event_idx").on(table.provider, table.eventId),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderLineItemId: uuid("order_line_item_id")
      .notNull()
      .references(() => orderLineItems.id, { onDelete: "restrict" }),
    amountCents: integer("amount_cents").notNull(),
    stripeRefundId: text("stripe_refund_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("refunds_line_item_idx").on(table.orderLineItemId)],
);

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, { fields: [orders.buyerId], references: [users.id] }),
  lineItems: many(orderLineItems),
}));

export const orderLineItemsRelations = relations(orderLineItems, ({ one, many }) => ({
  order: one(orders, { fields: [orderLineItems.orderId], references: [orders.id] }),
  listing: one(listings, { fields: [orderLineItems.listingId], references: [listings.id] }),
  seller: one(users, { fields: [orderLineItems.sellerId], references: [users.id] }),
  purchases: many(purchases),
  refunds: many(refunds),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  buyer: one(users, { fields: [purchases.buyerId], references: [users.id] }),
  listing: one(listings, { fields: [purchases.listingId], references: [listings.id] }),
  orderLineItem: one(orderLineItems, {
    fields: [purchases.orderLineItemId],
    references: [orderLineItems.id],
  }),
  downloadGrants: many(downloadGrants),
}));

export const downloadGrantsRelations = relations(downloadGrants, ({ one }) => ({
  purchase: one(purchases, { fields: [downloadGrants.purchaseId], references: [purchases.id] }),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  orderLineItem: one(orderLineItems, {
    fields: [refunds.orderLineItemId],
    references: [orderLineItems.id],
  }),
}));
