import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import postgres from "postgres";

import { listings, users } from "@/db/schema";
import { closeDb, getDb } from "@/lib/db";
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

describe.skipIf(!dbReady)("database schema (integration)", () => {
  beforeAll(async () => {
    await runMigrations(databaseUrl);
  });

  afterAll(async () => {
    await closeDb();
  });

  it("enforces case-insensitive unique username", async () => {
    const db = getDb();

    await db.insert(users).values({
      email: "alice@example.com",
      username: "Alice",
      passwordHash: "hash",
    });

    await expect(
      db.insert(users).values({
        email: "alice2@example.com",
        username: "alice",
        passwordHash: "hash",
      }),
    ).rejects.toThrow();

    await db.delete(users).where(eq(users.email, "alice@example.com"));
  });

  it("requires valid seller_id for listings FK", async () => {
    const db = getDb();

    await expect(
      db.insert(listings).values({
        sellerId: "00000000-0000-0000-0000-000000000000",
        slug: "test-listing",
        title: "Test",
      }),
    ).rejects.toThrow();
  });
});
