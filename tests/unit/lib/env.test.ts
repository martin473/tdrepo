import { afterEach, describe, expect, it, vi } from "vitest";

import { getEnv, resetEnvCache } from "@/lib/env";

describe("getEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("uses defaults in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvCache();
    const env = getEnv();
    expect(env.DATABASE_URL).toContain("postgresql://");
    expect(env.S3_FORCE_PATH_STYLE).toBe(true);
  });

  it("rejects missing DATABASE_URL in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.DATABASE_URL;
    resetEnvCache();
    expect(() => getEnv()).toThrow();
  });
});
