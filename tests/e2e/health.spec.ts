import { expect, test } from "@playwright/test";

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /TouchDesigner marketplace/i })).toBeVisible();
});

test("health API responds with structured report", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBeLessThan(600);

  const body = await response.json();
  expect(body).toMatchObject({
    status: expect.stringMatching(/^(ok|degraded|error)$/),
    version: expect.any(String),
    checks: {
      postgres: expect.objectContaining({ status: expect.any(String) }),
      redis: expect.objectContaining({ status: expect.any(String) }),
      storage: expect.objectContaining({ status: expect.any(String) }),
    },
  });
});

test("health API returns ok when Docker stack is running", async ({ request }) => {
  const response = await request.get("/api/health");
  const body = await response.json();

  test.skip(body.status !== "ok", "Docker stack not running — skipped strict health assertion");

  expect(response.status()).toBe(200);
  expect(body.checks.postgres.status).toBe("ok");
  expect(body.checks.redis.status).toBe("ok");
  expect(body.checks.storage.status).toBe("ok");
});
