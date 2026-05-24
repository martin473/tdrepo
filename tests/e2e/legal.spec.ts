import { test, expect } from "@playwright/test";

const legalPaths = ["/faq", "/pricing", "/terms", "/privacy", "/refund", "/dmca"];

for (const path of legalPaths) {
  test(`legal page loads: ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("h1")).toBeVisible();
  });
}
