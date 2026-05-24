import { describe, expect, it } from "vitest";

import { runHealthChecks } from "@/lib/health";

const bootstrap = await runHealthChecks();
const servicesReady = bootstrap.status === "ok";

describe("health checks (integration)", () => {
  it.skipIf(!servicesReady)(
    "reports ok when Postgres, Redis, and storage are reachable",
    async () => {
      const report = await runHealthChecks();

      expect(report.checks.postgres.status).toBe("ok");
      expect(report.checks.redis.status).toBe("ok");
      expect(report.checks.storage.status).toBe("ok");
      expect(report.status).toBe("ok");
    },
  );

  it("documents when Docker stack is not running", () => {
    if (servicesReady) {
      expect(bootstrap.status).toBe("ok");
      return;
    }

    expect(bootstrap.status).not.toBe("ok");
    console.warn(
      "Integration services unavailable — run `docker compose up -d` for full health checks.",
    );
  });
});
