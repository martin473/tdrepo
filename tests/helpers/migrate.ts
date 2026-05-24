import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

import { getEnv, resetEnvCache } from "@/lib/env";

export async function runMigrations(databaseUrl?: string): Promise<void> {
  resetEnvCache();
  if (databaseUrl) {
    process.env.DATABASE_URL = databaseUrl;
  }

  const url = databaseUrl ?? getEnv().DATABASE_URL;
  const client = postgres(url, { max: 1 });
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const db = drizzle(client);

  await migrate(db, { migrationsFolder: "./db/migrations" });
  await client.end({ timeout: 5 });
}
