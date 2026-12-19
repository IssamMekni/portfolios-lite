import { expect, test } from "@playwright/test";

test("creates, renames, duplicates, and deletes portfolios", async ({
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
  const firstName = `E2E portfolio ${suffix}`;
  const renamedName = `${firstName} renamed`;
  const duplicateName = `Copy of ${renamedName}`;
  let authenticated = false;

  async function deletePortfolio(name: string) {
    const portfolio = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name, exact: true }) });
    if ((await portfolio.count()) === 0) {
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
    authenticated = true;

    await page.getByRole("button", { name: "New portfolio" }).click();
    await page.getByRole("radio", { name: /Paper/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Portfolio name").fill(firstName);
    await page.getByRole("button", { name: "Create portfolio" }).click();
    await expect(page).toHaveURL(/\/dashboard\/portfolios\/[0-9a-f-]+\/edit$/);
    await expect(
      page.getByRole("heading", { name: "Edit portfolio" }),
    ).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill("E2E preview name");
    const preview = page.frameLocator(
      'iframe[title="Live portfolio preview"]',
    );
    await expect(
      preview.getByRole("heading", { name: "E2E preview name" }),
    ).toBeVisible();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await page.reload();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
      "E2E preview name",
    );

    await page.goto("/dashboard/portfolios");
    let portfolio = page
      .getByRole("list", { name: "Your portfolios" })
      .getByRole("listitem")
      .filter({
        has: page.getByRole("link", { name: firstName, exact: true }),
      });
    await expect(portfolio).toHaveCount(1);
    await portfolio.getByRole("button", { name: "Rename" }).click();
    await page.getByLabel("Portfolio name").fill(renamedName);
    await page.getByRole("button", { name: "Save name" }).click();

    portfolio = page
      .getByRole("list", { name: "Your portfolios" })
      .getByRole("listitem")
      .filter({
        has: page.getByRole("link", { name: renamedName, exact: true }),
      });
    await expect(portfolio).toHaveCount(1);
    await portfolio.getByRole("button", { name: "Duplicate" }).click();
    await page.getByLabel("Copy name").fill(duplicateName);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Duplicate", exact: true })
      .click();
    await expect(
      page.getByRole("link", { name: duplicateName, exact: true }),
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("link", { name: renamedName, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: duplicateName, exact: true }),
    ).toBeVisible();

    await deletePortfolio(duplicateName);
    await deletePortfolio(renamedName);
  } finally {
    if (authenticated) {
      await page.goto("/dashboard/portfolios");
      await deletePortfolio(duplicateName);
      await deletePortfolio(renamedName);
      await deletePortfolio(firstName);
    }
  }
});
