import { expect, test } from "@playwright/test";

test("shows the product landing page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your portfolio, live in five minutes." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Create your portfolio" }).first(),
  ).toHaveAttribute("href", "/signup");
  await expect(page.getByRole("link", { name: "See an example" })).toHaveAttribute(
    "href",
    "#templates",
  );
  await expect(page.getByTitle("Paper portfolio preview")).toHaveAttribute(
    "src",
    "/preview/sample/paper",
  );
  await expect(page.getByTitle("Console portfolio preview")).toHaveAttribute(
    "src",
    "/preview/sample/console",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("renders auth options and protects private routes", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/login");

  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with GitHub" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/login\?next=%2Fonboarding$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await page.goto("/dashboard/projects");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fprojects$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await page.goto("/dashboard/portfolios");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fportfolios$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await page.goto("/preview/22222222-2222-4222-8222-222222222222");
  await expect(page).toHaveURL(
    /\/login\?next=%2Fpreview%2F22222222-2222-4222-8222-222222222222$/,
  );
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await page.goto("/signup?next=%2Fdashboard");
  await expect(
    page.getByRole("heading", { name: "Create your portfolio" }),
  ).toBeVisible();
});

test("shows responsive dashboard navigation for an authenticated user", async ({
  page,
}) => {
  const email = process.env.E2E_TEST_USER_EMAIL;
  const password = process.env.E2E_TEST_USER_PASSWORD;
  if (!email || !password) {
    test.skip(true, "Requires a dedicated non-production Supabase E2E account.");
    return;
  }

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.setViewportSize({ width: 1280, height: 800 });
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
