import { eq } from "drizzle-orm";

import { sellerAccounts, type payoutStatusEnum } from "@/db/schema";
import type { Db } from "@/lib/db";
import type { PayoutStatus } from "@/modules/payments/schemas";

type PayoutStatusDb = (typeof payoutStatusEnum.enumValues)[number];

export async function findSellerAccountByUserId(db: Db, userId: string) {
  return db.query.sellerAccounts.findFirst({
    where: eq(sellerAccounts.userId, userId),
  });
}

export async function findSellerAccountByStripeId(db: Db, stripeAccountId: string) {
  return db.query.sellerAccounts.findFirst({
    where: eq(sellerAccounts.stripeAccountId, stripeAccountId),
  });
}

export async function ensureSellerAccount(db: Db, userId: string) {
  const existing = await findSellerAccountByUserId(db, userId);
  if (existing) return existing;

  const [created] = await db.insert(sellerAccounts).values({ userId }).returning();
  return created!;
}

export async function setSellerStripeAccountId(
  db: Db,
  userId: string,
  stripeAccountId: string,
  payoutStatus: PayoutStatus = "pending",
) {
  await ensureSellerAccount(db, userId);
  const [updated] = await db
    .update(sellerAccounts)
    .set({
      stripeAccountId,
      payoutStatus: payoutStatus as PayoutStatusDb,
      updatedAt: new Date(),
    })
    .where(eq(sellerAccounts.userId, userId))
    .returning();
  return updated!;
}

export async function updateSellerPayoutStatus(
  db: Db,
  userId: string,
  payoutStatus: PayoutStatus,
) {
  const [updated] = await db
    .update(sellerAccounts)
    .set({
      payoutStatus: payoutStatus as PayoutStatusDb,
      updatedAt: new Date(),
    })
    .where(eq(sellerAccounts.userId, userId))
    .returning();
  return updated ?? null;
}

export async function updateSellerPayoutStatusByStripeId(
  db: Db,
  stripeAccountId: string,
  payoutStatus: PayoutStatus,
) {
  const [updated] = await db
    .update(sellerAccounts)
    .set({
      payoutStatus: payoutStatus as PayoutStatusDb,
      updatedAt: new Date(),
    })
    .where(eq(sellerAccounts.stripeAccountId, stripeAccountId))
    .returning();
  return updated ?? null;
}
