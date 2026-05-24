import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  S3_ENDPOINT: z.string().url().default("http://localhost:9000"),
  S3_ACCESS_KEY_ID: z.string().min(1).default("minioadmin"),
  S3_SECRET_ACCESS_KEY: z.string().min(1).default("minioadmin"),
  S3_BUCKET: z.string().min(1).default("tdsite"),
  S3_REGION: z.string().min(1).default("us-east-1"),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
});

const envSchemaWithDefaults = envSchema.transform((data) => ({
  ...data,
  DATABASE_URL:
    data.DATABASE_URL ??
    (data.NODE_ENV === "production"
      ? (() => {
          throw new Error("DATABASE_URL is required in production");
        })()
      : "postgresql://tdsite:tdsite@localhost:5432/tdsite"),
}));

export type Env = z.infer<typeof envSchemaWithDefaults>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  cached = envSchemaWithDefaults.parse(process.env);
  return cached;
}

/** Reset cached env — for tests only. */
export function resetEnvCache(): void {
  cached = null;
}
