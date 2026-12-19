import { expect, test } from "@playwright/test";

test("shares projects across portfolios while keeping references ordered separately", async ({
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
  const firstName = `E2E project portfolio ${suffix}`;
  const secondName = `E2E project portfolio ${suffix} second`;
  const projectTitle = `E2E shared project ${suffix}`;
  const updatedTitle = `${projectTitle} updated`;
  const secondProjectTitle = `E2E second project ${suffix}`;
  let firstCreated = false;
  let secondCreated = false;

  async function createPortfolio(name: string) {
    await page.goto("/dashboard/portfolios");
    await page.getByRole("button", { name: "New portfolio" }).click();
    await page.getByRole("radio", { name: /Paper/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Portfolio name").fill(name);
    await page.getByRole("button", { name: "Create portfolio" }).click();
    await expect(page).toHaveURL(/\/dashboard\/portfolios\/[0-9a-f-]+\/edit$/);
  }

  async function deletePortfolio(name: string) {
    await page.goto("/dashboard/portfolios");
    const portfolio = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name, exact: true }) });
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

  async function deleteProject(title: string) {
    await page.goto("/dashboard/projects");
    const project = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
    if (!(await project.count())) {
      return;
    }

    await project.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete project" })
      .click();
    await expect(project).toHaveCount(0);
  }

  try {
    await page.goto("/login?next=%2Fdashboard%2Fportfolios");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard\/portfolios$/);

    await createPortfolio(firstName);
    firstCreated = true;
    await page.getByRole("button", { name: "Projects (0)" }).click();
    await page.getByRole("button", { name: "Create and add project" }).click();
    await page.getByLabel("Title").fill(projectTitle);
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(
      page.getByRole("button", { name: "Projects (1)" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Create and add project" }).click();
    await page.getByLabel("Title").fill(secondProjectTitle);
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(
      page.getByRole("button", { name: "Projects (2)" }),
    ).toBeVisible();

    await createPortfolio(secondName);
    secondCreated = true;
    await page.getByRole("button", { name: "Projects (0)" }).click();
    const projectPicker = page.getByLabel("Choose a project from your library");
    await projectPicker.selectOption({ label: projectTitle });
    await page.getByRole("button", { name: "Add selected project" }).click();
    await expect(
      page.getByRole("button", { name: "Projects (1)" }),
    ).toBeVisible();
    await projectPicker.selectOption({ label: secondProjectTitle });
    await page.getByRole("button", { name: "Add selected project" }).click();
    await expect(
      page.getByRole("button", { name: "Projects (2)" }),
    ).toBeVisible();
    await expect(page.getByText("Used in 2 portfolios")).toBeVisible();

    await page
      .getByRole("button", { name: `Move ${secondProjectTitle} up` })
      .click();
    await expect(
      page.getByText("Portfolio project order saved."),
    ).toBeVisible();
    const secondPortfolioProjects = page.getByRole("list", {
      name: "Projects in this portfolio",
    });
    await expect(
      secondPortfolioProjects.getByRole("listitem").nth(0),
    ).toContainText(secondProjectTitle);

    await page.getByRole("button", { name: `Edit ${projectTitle}` }).click();
    await page.getByLabel("Title").fill(updatedTitle);
    await expect(page.getByText("All changes saved")).toBeVisible({
      timeout: 10_000,
    });
    const preview = page.frameLocator('iframe[title="Live portfolio preview"]');
    await expect(
      preview.getByRole("heading", { name: updatedTitle }),
    ).toBeVisible();

    await page.goto("/dashboard/portfolios");
    await page.getByRole("link", { name: firstName, exact: true }).click();
    await page.getByRole("button", { name: "Projects (2)" }).click();
    const firstPortfolioProjects = page.getByRole("list", {
      name: "Projects in this portfolio",
    });
    await expect(
      firstPortfolioProjects.getByRole("listitem").nth(0),
    ).toContainText(updatedTitle);
    await expect(
      firstPortfolioProjects.getByRole("listitem").nth(1),
    ).toContainText(secondProjectTitle);

    await page.goto("/dashboard/portfolios");
    await page.getByRole("link", { name: secondName, exact: true }).click();
    await page.getByRole("button", { name: "Projects (2)" }).click();
    await page.getByRole("button", { name: `Remove ${updatedTitle}` }).click();
    await page.goto("/dashboard/projects");
    const sharedProject = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: updatedTitle, exact: true }),
    });
    await expect(sharedProject).toContainText("Used in 1 portfolio");

    await deletePortfolio(firstName);
    firstCreated = false;
    await deletePortfolio(secondName);
    secondCreated = false;

    await page.goto("/dashboard/projects");
    const project = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: updatedTitle, exact: true }),
    });
    await project.getByRole("button", { name: "Delete" }).click();
    await expect(
      page.getByRole("dialog").getByText(/isn’t used in any portfolios/),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete project" })
      .click();
    await expect(project).toHaveCount(0);
  } finally {
    if (firstCreated) {
      await deletePortfolio(firstName);
    }
    if (secondCreated) {
      await deletePortfolio(secondName);
    }
    await deleteProject(updatedTitle);
    await deleteProject(projectTitle);
    await deleteProject(secondProjectTitle);
  }
});
