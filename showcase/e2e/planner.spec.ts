import { expect, test } from "@playwright/test";

test("the planner link opens the planner built from this checkout", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open the dinner planner" }).click();
  await expect(page.getByRole("heading", { name: "Plan your rotation dinner" })).toBeVisible();
  expect(new URL(page.url()).hostname).toBe("localhost");
});
