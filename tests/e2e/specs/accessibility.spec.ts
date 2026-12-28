import AxeBuilder from "@axe-core/playwright";
import { expect, test, seedPassword, seedUsername } from "../support/fixtures.js";

const accessibilityTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test("TC-048 REQ-001 REQ-003 FUNC-001 FUNC-003 QV-014 checks login and task list accessibility", async ({
  page,
  loginPage,
  taskListPage,
  runMarker,
}) => {
  await loginPage.goto();
  const loginResults = await new AxeBuilder({ page })
    .withTags(accessibilityTags)
    .analyze();
  expect(
    loginResults.violations,
    `Login page axe violations: ${JSON.stringify(loginResults.violations)}`,
  ).toEqual([]);

  await loginPage.login(seedUsername, seedPassword);
  await loginPage.expectAuthenticated(seedUsername);
  const taskTitle = `${runMarker}-accessibility`;
  await taskListPage.createTask(taskTitle, `${runMarker} accessibility fixture`);
  await expect(taskListPage.taskCard(taskTitle)).toBeVisible();

  const taskListResults = await new AxeBuilder({ page })
    .withTags(accessibilityTags)
    .analyze();
  expect(
    taskListResults.violations,
    `Task list axe violations: ${JSON.stringify(taskListResults.violations)}`,
  ).toEqual([]);
});
