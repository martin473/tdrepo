import { expect, test } from "@playwright/test";

test("browse page loads", async ({ page }) => {
  await page.goto("/browse");
  await expect(page.getByRole("heading", { name: "Browse" })).toBeVisible();
});

test("home links to browse", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Browse listings" }).click();
  await expect(page).toHaveURL(/\/browse/);
});
