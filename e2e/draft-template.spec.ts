import { expect, test } from "@playwright/test";

test("switches and persists a portfolio template and accent option", async ({
  page,
}) => {
  const email = process.env.E2E_TEST_USER_EMAIL;
  const password = process.env.E2E_TEST_USER_PASSWORD;
  if (!email || !password) {
    test.skip(
      true,
      "Requires a dedicated non-production Supabase E2E account.",
    );
    return;
  }

  const suffix = Date.now();
  const portfolioName = `E2E template portfolio ${suffix}`;
  const profileName = `Template preview ${suffix}`;
  let created = false;

  async function deletePortfolio() {
    await page.goto("/dashboard/portfolios");
    const portfolio = page.getByRole("listitem").filter({
      has: page.getByRole("link", { name: portfolioName, exact: true }),
    });
    if (!(await portfolio.count())) {
      return;
    }

    await portfolio.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete portfolio" })
      .click();
    await expect(portfolio).toHaveCount(0);
  }

  try {
    await page.goto("/login?next=%2Fdashboard%2Fportfolios");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard\/portfolios$/);

    await page.getByRole("button", { name: "New portfolio" }).click();
    await page.getByRole("radio", { name: /Paper/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Portfolio name").fill(portfolioName);
    await page.getByRole("button", { name: "Create portfolio" }).click();
    await expect(page).toHaveURL(/\/dashboard\/portfolios\/[0-9a-f-]+\/edit$/);
    created = true;

    await page.getByLabel("Name", { exact: true }).fill(profileName);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: "Template", exact: true }).click();
    await page.getByRole("button", { name: "Use Console" }).click();
    await expect(page.getByText("Template saved.")).toBeVisible();

    const preview = page.frameLocator('iframe[title="Live portfolio preview"]');
    await expect(preview.locator('[data-template="console"]')).toBeVisible();
    await page.getByRole("button", { name: "Amber" }).click();
    await expect(page.getByText("Template saved.")).toBeVisible();
    await expect(preview.locator('[data-template="console"]')).toHaveCSS(
      "--console-accent",
      "#FFB454",
    );

    await page.reload();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
      profileName,
    );
    await page.getByRole("button", { name: "Template", exact: true }).click();
    const consoleCard = page
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Console" }) });
    await expect(
      consoleCard.getByRole("button", { name: "Selected" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Amber" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preview.locator('[data-template="console"]')).toBeVisible();
    await expect(preview.locator('[data-template="console"]')).toHaveCSS(
      "--console-accent",
      "#FFB454",
    );
  } finally {
    if (created) {
      await deletePortfolio();
    }
  }
});
