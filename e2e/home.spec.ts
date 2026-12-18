import { expect, test } from "@playwright/test";

test("shows the product landing page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Portfolios" })).toBeVisible();
});

test("shows responsive dashboard navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/dashboard");
  await expect(
    page.getByRole("complementary", { name: "Dashboard sidebar" }),
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("Not published")).toBeVisible();

  await page.setViewportSize({ width: 360, height: 800 });
  await expect(
    page.getByRole("complementary", { name: "Dashboard sidebar" }),
  ).toBeHidden();
  await expect(
    page.getByRole("navigation", { name: "Mobile dashboard navigation" }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  const firstMobileLink = page
    .getByRole("navigation", { name: "Mobile dashboard navigation" })
    .getByRole("link", { name: "Overview" });
  await expect(firstMobileLink).toBeFocused();
  await expect
    .poll(() =>
      firstMobileLink.evaluate(
        (element) => getComputedStyle(element).outlineColor,
      ),
    )
    .toBe("rgb(79, 70, 229)");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
