import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import postgres from "postgres";

import { sellerAccounts, users } from "@/db/schema";
import { closeDb, getDb } from "@/lib/db";
import { applyStripeAccountUpdated } from "@/modules/payments/connect.service";
import { runMigrations } from "@/tests/helpers/migrate";

const databaseUrl = process.env.DATABASE_URL ?? "postgresql://tdsite:tdsite@localhost:5432/tdsite";

async function postgresReachable(): Promise<boolean> {
  try {
    const client = postgres(databaseUrl, { max: 1, connect_timeout: 3 });
    await client`SELECT 1`;
    await client.end({ timeout: 3 });
    return true;
  } catch {
    return false;
  }
}

const dbReady = await postgresReachable();

describe.skipIf(!dbReady)("stripe connect (integration)", () => {
  const stripeAccountId = "acct_test_s7_integration";
  let userId: string;

  beforeAll(async () => {
    await runMigrations(databaseUrl);

    const db = getDb();
    const [user] = await db
      .insert(users)
      .values({
        email: "seller-s7@example.com",
        username: "seller_s7",
        passwordHash: "hash",
      })
      .returning();

    userId = user!.id;

    await db.insert(sellerAccounts).values({
      userId,
      stripeAccountId,
      payoutStatus: "pending",
    });
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(sellerAccounts).where(eq(sellerAccounts.userId, userId));
    await db.delete(users).where(eq(users.id, userId));
    await closeDb();
  });

  it("sets payout_status active from account.updated snapshot", async () => {
    const updated = await applyStripeAccountUpdated({
      id: stripeAccountId,
      charges_enabled: true,
      payouts_enabled: true,
      details_submitted: true,
    });

    expect(updated?.payoutStatus).toBe("active");

    const db = getDb();
    const row = await db.query.sellerAccounts.findFirst({
      where: eq(sellerAccounts.userId, userId),
    });
    expect(row?.payoutStatus).toBe("active");
  });
});
