import { expect, test } from "@playwright/test";

test("creates, edits, reorders, and deletes projects", async ({ page }) => {
  const email = process.env.E2E_TEST_USER_EMAIL;
  const password = process.env.E2E_TEST_USER_PASSWORD;
  if (!email || !password) {
    test.skip(true, "Requires a dedicated non-production Supabase E2E account.");
    return;
  }

  const suffix = Date.now();
  const firstTitle = `E2E project ${suffix}`;
  const secondTitle = `E2E project ${suffix} second`;
  const updatedTitle = `${secondTitle} updated`;

  await page.goto("/login?next=%2Fdashboard%2Fprojects");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard\/projects$/);

  await page.getByRole("button", { name: "Add project" }).click();
  await page.getByLabel("Title").fill(firstTitle);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: firstTitle })).toBeVisible();

  await page.getByRole("button", { name: "Add project" }).click();
  await page.getByLabel("Title").fill(secondTitle);
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { name: secondTitle })).toBeVisible();

  const projectList = page.getByRole("list", {
    name: "Projects, ordered for your portfolio",
  });
  let projectItems = projectList.getByRole("listitem");
  await expect(projectItems.nth(0)).toContainText(firstTitle);
  await expect(projectItems.nth(1)).toContainText(secondTitle);

  await page.getByRole("button", { name: `Move ${secondTitle} up` }).click();
  await expect(page.getByRole("status")).toContainText("Project order saved.");
  projectItems = projectList.getByRole("listitem");
  await expect(projectItems.nth(0)).toContainText(secondTitle);

  const secondProject = projectItems.filter({ hasText: secondTitle });
  await secondProject.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Title").fill(updatedTitle);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: updatedTitle })).toBeVisible();

  await page.reload();
  projectItems = projectList.getByRole("listitem");
  await expect(projectItems.nth(0)).toContainText(updatedTitle);
  await expect(projectItems.nth(1)).toContainText(firstTitle);

  await projectItems
    .filter({ hasText: updatedTitle })
    .getByRole("button", { name: "Delete" })
    .click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByRole("heading", { name: updatedTitle })).toHaveCount(0);

  await projectItems
    .filter({ hasText: firstTitle })
    .getByRole("button", { name: "Delete" })
    .click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByRole("heading", { name: firstTitle })).toHaveCount(0);
});
