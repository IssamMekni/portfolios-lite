import { expect, test } from "@playwright/test";

test("renders Paper at mobile, tablet, and desktop sizes without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/preview/sample/paper");
  await expect(
    page.getByRole("heading", { level: 1, name: "Avery Morgan" }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);

    if (width !== 320) {
      await expect(page).toHaveScreenshot(`paper-${width}.png`, {
        fullPage: true,
      });
    }
  }
});

test("renders Console at mobile, tablet, and desktop sizes without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/preview/sample/console");
  await expect(
    page.getByRole("heading", { level: 1, name: "Avery Morgan" }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);

    if (width !== 320) {
      await expect(page).toHaveScreenshot(`console-${width}.png`, {
        fullPage: true,
      });
    }
  }
});

test("returns not found for an unknown sample template", async ({ page }) => {
  await page.goto("/preview/sample/unknown");

  await expect(page.getByText("This page could not be found.")).toBeVisible();
});
