import { HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";
import postgres from "postgres";
import { createClient } from "redis";

import { getEnv } from "@/lib/env";

export type CheckStatus = "ok" | "error" | "skipped";

export type ServiceCheck = {
  status: CheckStatus;
  latencyMs?: number;
  message?: string;
};

export type HealthReport = {
  status: "ok" | "degraded" | "error";
  version: string;
  checks: {
    postgres: ServiceCheck;
    redis: ServiceCheck;
    storage: ServiceCheck;
  };
};

const CHECK_TIMEOUT_MS = 5_000;

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}

async function timed<T>(
  fn: () => Promise<T>,
  label: string,
): Promise<{ result: T; latencyMs: number }> {
  const start = performance.now();
  const result = await withTimeout(fn(), CHECK_TIMEOUT_MS, label);
  return { result, latencyMs: Math.round(performance.now() - start) };
}

export async function checkPostgres(databaseUrl: string): Promise<ServiceCheck> {
  try {
    const { latencyMs } = await timed(async () => {
      const sql = postgres(databaseUrl, { max: 1, connect_timeout: 5 });
      try {
        await sql`SELECT 1`;
      } finally {
        await sql.end({ timeout: 5 });
      }
    }, "postgres");
    return { status: "ok", latencyMs };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Postgres unreachable",
    };
  }
}

export async function checkRedis(redisUrl: string): Promise<ServiceCheck> {
  const client = createClient({
    url: redisUrl,
    socket: { connectTimeout: CHECK_TIMEOUT_MS, reconnectStrategy: false },
  });
  try {
    const { latencyMs } = await timed(async () => {
      await client.connect();
      await client.ping();
    }, "redis");
    return { status: "ok", latencyMs };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Redis unreachable",
    };
  } finally {
    if (client.isOpen) {
      await client.quit().catch(() => undefined);
    }
  }
}

export async function checkStorage(env: ReturnType<typeof getEnv>): Promise<ServiceCheck> {
  const client = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  });

  try {
    const { latencyMs } = await timed(async () => {
      await client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }));
    }, "storage");
    return { status: "ok", latencyMs };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Storage unreachable",
    };
  }
}

export function aggregateHealth(
  checks: HealthReport["checks"],
  version: string,
): HealthReport {
  const values = Object.values(checks);
  const errors = values.filter((c) => c.status === "error").length;
  const oks = values.filter((c) => c.status === "ok").length;

  let status: HealthReport["status"] = "ok";
  if (errors === values.length) {
    status = "error";
  } else if (errors > 0) {
    status = "degraded";
  } else if (oks === 0) {
    status = "degraded";
  }

  return { status, version, checks };
}

export async function runHealthChecks(options?: {
  skipExternal?: boolean;
}): Promise<HealthReport> {
  const version = process.env.npm_package_version ?? "0.0.0";

  if (options?.skipExternal) {
    return aggregateHealth(
      {
        postgres: { status: "skipped", message: "External checks disabled" },
        redis: { status: "skipped", message: "External checks disabled" },
        storage: { status: "skipped", message: "External checks disabled" },
      },
      version,
    );
  }

  const env = getEnv();
  const [postgresCheck, redisCheck, storageCheck] = await Promise.all([
    checkPostgres(env.DATABASE_URL),
    checkRedis(env.REDIS_URL),
    checkStorage(env),
  ]);

  return aggregateHealth(
    {
      postgres: postgresCheck,
      redis: redisCheck,
      storage: storageCheck,
    },
    version,
  );
}
