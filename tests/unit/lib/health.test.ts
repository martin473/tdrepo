import { describe, expect, it } from "vitest";

import { aggregateHealth, type HealthReport } from "@/lib/health";

describe("aggregateHealth", () => {
  it("returns ok when all checks pass", () => {
    const checks: HealthReport["checks"] = {
      postgres: { status: "ok", latencyMs: 5 },
      redis: { status: "ok", latencyMs: 2 },
      storage: { status: "ok", latencyMs: 10 },
    };

    expect(aggregateHealth(checks, "0.0.0")).toEqual({
      status: "ok",
      version: "0.0.0",
      checks,
    });
  });

  it("returns degraded when one check fails", () => {
    const checks: HealthReport["checks"] = {
      postgres: { status: "ok", latencyMs: 5 },
      redis: { status: "error", message: "connection refused" },
      storage: { status: "ok", latencyMs: 10 },
    };

    expect(aggregateHealth(checks, "0.0.0").status).toBe("degraded");
  });

  it("returns error when all checks fail", () => {
    const checks: HealthReport["checks"] = {
      postgres: { status: "error", message: "down" },
      redis: { status: "error", message: "down" },
      storage: { status: "error", message: "down" },
    };

    expect(aggregateHealth(checks, "0.0.0").status).toBe("error");
  });
});
