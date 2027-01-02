import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { SignJWT } from "jose";
import { test, expect, jwtSecret, seedPassword, seedUsername, seedUserId } from "../support/fixtures.js";

test.describe("authentication", () => {
  test("TC-018 REQ-001 FUNC-001 QV-021 logs in successfully", async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(seedUsername, seedPassword);
    await loginPage.expectAuthenticated(seedUsername);
  });

  test("TC-019 REQ-001 FUNC-001 QV-021 QV-012 rejects invalid credentials", async ({
    page,
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(seedUsername, `${randomUUID()}-invalid`);
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("heading", { name: "タスク一覧" })).toHaveCount(0);
  });

  test("TC-020 REQ-001 FUNC-002 QV-021 logout revokes the browser session", async ({
    page,
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(seedUsername, seedPassword);
    await loginPage.expectAuthenticated(seedUsername);
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page.getByRole("button", { name: "ログイン" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "ログイン" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "タスク一覧" })).toHaveCount(0);
  });
});

test.describe("task workflows", () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login(seedUsername, seedPassword);
    await loginPage.expectAuthenticated(seedUsername);
  });

  test("TC-021 REQ-002 REQ-004 REQ-006 FUNC-004 FUNC-005 FUNC-006 QV-001 QV-002 QV-022 creates edits and deletes a task", async ({
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-created`;
    const editedTitle = `${runMarker}-edited`;
    await taskListPage.createTask(title, `${runMarker} description`);
    await expect(taskListPage.taskCard(title)).toBeVisible();

    await taskListPage.editTask(title, editedTitle, `${runMarker} updated description`);
    await expect(taskListPage.taskCard(editedTitle)).toBeVisible();
    await expect(taskListPage.taskCard(title)).toHaveCount(0);

    await taskListPage.deleteTask(editedTitle);
    await expect(taskListPage.taskCard(editedTitle)).toHaveCount(0);
  });

  test("TC-022 REQ-003 FUNC-003 FUNC-007 QV-002 QV-021 searches title and description case-insensitively", async ({
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-title-match`;
    const descriptionMatch = `${runMarker}-description-match`;
    const unrelated = `${runMarker}-unrelated`;
    await taskListPage.createTask(title, `${runMarker} title fixture`);
    await taskListPage.createTask(`${runMarker}-second`, descriptionMatch);
    await taskListPage.createTask(unrelated, "no search term here");

    await taskListPage.search(`${runMarker.toUpperCase()}-TITLE`);
    await expect(taskListPage.taskCard(title)).toBeVisible();
    await expect(taskListPage.taskCard(unrelated)).toHaveCount(0);

    await taskListPage.search(`${runMarker.toUpperCase()}-DESCRIPTION`);
    await expect(taskListPage.taskCard(`${runMarker}-second`)).toBeVisible();
    await expect(taskListPage.taskCard(unrelated)).toHaveCount(0);

    await taskListPage.search(`${runMarker}-absent`);
    await expect(taskListPage.taskCard(title)).toHaveCount(0);
    await expect(taskListPage.taskCard(`${runMarker}-second`)).toHaveCount(0);
  });

  test("TC-023 REQ-004 FUNC-008 QV-002 QV-012 QV-022 validates title and description boundaries", async ({
    page,
    taskListPage,
    runMarker,
  }) => {
    await taskListPage.createTask("x", `${runMarker} one-character title`);
    await expect(taskListPage.taskCard("x", runMarker)).toBeVisible();

    const maxTitle = `${runMarker}-`.padEnd(120, "t").slice(0, 120);
    await taskListPage.createTask(maxTitle, `${runMarker} maximum title`);
    await expect(taskListPage.taskCard(maxTitle)).toBeVisible();

    const maxDescription = `${runMarker} ${"😀".repeat(2000 - runMarker.length - 1)}`;
    await taskListPage.createTask(`${runMarker}-max-description`, maxDescription);
    await expect(taskListPage.taskCard(`${runMarker}-max-description`)).toBeVisible();

    await taskListPage.createTask(`${runMarker}-empty-description`, "");
    await expect(taskListPage.taskCard(`${runMarker}-empty-description`)).toBeVisible();

    await taskListPage.submitTask("   ", `${runMarker} whitespace title`);
    await expect(page.getByRole("alert")).toContainText("タイトル");

    const longTitle = runMarker.padEnd(121, "t");
    await taskListPage.submitTask(longTitle, `${runMarker} long title`);
    await expect(page.getByRole("alert")).toContainText("タイトル");

    const overlongDescription = `${runMarker} ${"😀".repeat(2001 - runMarker.length - 1)}`;
    await taskListPage.submitTask(`${runMarker}-long-description`, overlongDescription);
    await expect(page.getByRole("alert")).toContainText("説明");

    const savedTitles = await page.evaluate(async (marker) => {
      const response = await fetch(`/api/tasks?search=${encodeURIComponent(marker)}`);
      if (!response.ok) throw new Error(`Task validation lookup failed with HTTP ${response.status}`);
      const result = (await response.json()) as {
        items: Array<{ title: string }>;
      };
      return result.items.map((task) => task.title);
    }, runMarker);
    expect(savedTitles).not.toContain("   ");
    expect(savedTitles).not.toContain(longTitle);
    expect(savedTitles).not.toContain(`${runMarker}-long-description`);
  });

  test("TC-024 REQ-002 FUNC-003 FUNC-005 FUNC-006 QV-021 QV-022 denies access to another owner's task", async ({
    browser,
    page,
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-private`;
    await taskListPage.createTask(title, `${runMarker} owner-only`);
    await expect(taskListPage.taskCard(title)).toBeVisible();

    const taskId = await page.evaluate(async ({ marker, taskTitle }) => {
      const response = await fetch(`/api/tasks?search=${encodeURIComponent(marker)}`);
      if (!response.ok) throw new Error(`Owner task lookup failed with HTTP ${response.status}`);
      const result = (await response.json()) as {
        items: Array<{ taskId: string; title: string }>;
      };
      return result.items.find((task) => task.title === taskTitle)?.taskId ?? null;
    }, { marker: runMarker, taskTitle: title });
    if (!taskId) throw new Error("Owner task was not returned by the task API");

    const otherUserId = `e2e-other-${randomUUID()}`;
    if (otherUserId === seedUserId) throw new Error("Authorization test principals must be distinct");
    const token = await new SignJWT({ username: "e2e-other", userId: otherUserId })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(otherUserId)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(new TextEncoder().encode(jwtSecret));
    const otherContext = await browser.newContext({ baseURL: page.url() });
    try {
      await otherContext.addCookies([
        {
          name: "task_session",
          value: token,
          url: page.url(),
          httpOnly: true,
          sameSite: "Strict",
        },
      ]);
      const otherPage = await otherContext.newPage();
      await otherPage.goto("/");
      await expect(otherPage.getByText("ログイン中: e2e-other", { exact: true })).toBeVisible();
      await expect(otherPage.getByRole("heading", { name: title, exact: true })).toHaveCount(0);

      const statuses = await otherPage.evaluate(async (id) => {
        const list = await fetch("/api/tasks");
        const listed = (await list.json()) as {
          items: Array<{ taskId: string }>;
        };
        const get = await fetch(`/api/tasks/${id}`);
        const patch = await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "unauthorized update" }),
        });
        const deletion = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
        return {
          listed: listed.items.some((task) => task.taskId === id),
          get: get.status,
          patch: patch.status,
          delete: deletion.status,
        };
      }, taskId);
      expect(statuses).toEqual({ listed: false, get: 404, patch: 404, delete: 404 });
      const unchanged = await page.evaluate(async (id) => {
        const response = await fetch(`/api/tasks/${id}`);
        if (!response.ok) throw new Error(`Owner task lookup failed with HTTP ${response.status}`);
        const task = (await response.json()) as { title: string; description: string };
        return { title: task.title, description: task.description };
      }, taskId);
      expect(unchanged).toEqual({ title, description: `${runMarker} owner-only` });
    } finally {
      await otherContext.close();
    }
  });

  test("TC-025 REQ-005 FUNC-009 QV-008 QV-011 QV-021 QV-022 uploads downloads and deletes attachments", async ({
    page,
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-attachment-task`;
    await taskListPage.createTask(title, `${runMarker} attachment fixture`);
    await expect(taskListPage.taskCard(title)).toBeVisible();
    const card = taskListPage.taskCard(title);
    const content = Buffer.from(`${runMarker} attachment fixture\n`);
    const fileName = `${runMarker}.txt`;

    await card.locator('input[type="file"]').setInputFiles({
      name: fileName,
      mimeType: "text/plain",
      buffer: content,
    });
    const attachment = card.locator(".attachment-row").filter({ hasText: fileName });
    await expect(attachment).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await attachment.getByRole("button").first().click();
    const download = await downloadPromise;
    const downloadedPath = await download.path();
    if (!downloadedPath) throw new Error("Playwright did not provide a downloaded file path");
    expect(await readFile(downloadedPath)).toEqual(content);

    await attachment.getByRole("button", { name: "削除" }).click();
    await expect(attachment).toHaveCount(0);

    await card.locator('input[type="file"]').setInputFiles({
      name: `${runMarker}-too-large.txt`,
      mimeType: "text/plain",
      buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
    });
    await expect(page.getByRole("alert")).toContainText("5 MiB");
    await expect(card.locator(".attachment-row")).toHaveCount(0);
  });

  test("TC-037 CR-002 REQ-005 QV-012 QV-002 gives feedback for a disallowed file type", async ({
    page,
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-invalid-attachment-task`;
    await taskListPage.createTask(title, `${runMarker} invalid attachment fixture`);
    const card = taskListPage.taskCard(title);

    await card.locator('input[type="file"]').setInputFiles({
      name: `${runMarker}.bin`,
      mimeType: "application/octet-stream",
      buffer: Buffer.from("not an allowed media type"),
    });

    await expect(page.getByRole("alert")).toContainText(
      "PNG、JPEG、PDF、テキストファイルのみ添付できます。",
    );
    await expect(card.locator(".attachment-row")).toHaveCount(0);
  });

  test("TC-026 REQ-006 FUNC-004 FUNC-010 QV-008 QV-017 QV-031 observes processed event state by polling", async ({
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-event`;
    await taskListPage.createTask(title, `${runMarker} event fixture`);
    const status = taskListPage.taskCard(title).locator(".status");
    await expect(status).toContainText("processed", { timeout: 30_000 });
  });

  test("TC-044 CR-003 REQ-006 FUNC-010 QV-017 QV-029 displays the real-queue event status", async ({
    page,
    taskListPage,
    runMarker,
  }) => {
    const title = `${runMarker}-cr003-event`;
    await taskListPage.createTask(title, `${runMarker} event status fixture`);
    const card = taskListPage.taskCard(title);
    await expect(card.locator(".status")).toContainText("processed", { timeout: 30_000 });

    const apiStatus = await page.evaluate(async (marker) => {
      const tasksResponse = await fetch(`/api/tasks?search=${encodeURIComponent(marker)}`);
      if (!tasksResponse.ok) {
        throw new Error(`CR-003 task lookup failed with HTTP ${tasksResponse.status}`);
      }
      const tasks = (await tasksResponse.json()) as {
        items: Array<{ taskId: string; title: string }>;
      };
      const task = tasks.items.find((item) => item.title === `${marker}-cr003-event`);
      if (!task) throw new Error("CR-003 task was not returned by the API");
      const statusResponse = await fetch(`/api/tasks/${task.taskId}/events`);
      if (!statusResponse.ok) {
        throw new Error(`CR-003 event status lookup failed with HTTP ${statusResponse.status}`);
      }
      return (await statusResponse.json()) as { status: string };
    }, runMarker);
    expect(apiStatus.status).toBe("processed");
  });

  test("TC-077 CR-011 REQ-003 FUNC-003 QV-001 QV-011 switches createdAt sort and reflects selection", async ({
    page,
    taskListPage,
    runMarker,
  }) => {
    const oldest = `${runMarker}-oldest`;
    const newest = `${runMarker}-newest`;
    await taskListPage.createTask(oldest, `${runMarker} oldest fixture`);
    await taskListPage.createTask(newest, `${runMarker} newest fixture`);

    await taskListPage.search(runMarker);
    await expect(page.getByLabel("作成日時の並び順")).toHaveValue("desc");

    await taskListPage.sortByCreatedAt("asc");
    await expect(page.getByLabel("作成日時の並び順")).toHaveValue("asc");
    const ascendingTitles = await page
      .locator("li.task-card h3")
      .evaluateAll((headings) => headings.map((heading) => heading.textContent));
    expect(ascendingTitles.indexOf(oldest)).toBeLessThan(ascendingTitles.indexOf(newest));

    await taskListPage.sortByCreatedAt("desc");
    await expect(page.getByLabel("作成日時の並び順")).toHaveValue("desc");
    const descendingTitles = await page
      .locator("li.task-card h3")
      .evaluateAll((headings) => headings.map((heading) => heading.textContent));
    expect(descendingTitles.indexOf(newest)).toBeLessThan(descendingTitles.indexOf(oldest));
  });

  test("TC-032 REQ-010 FUNC-011 QV-001 QV-002 QV-012 creates edits displays and filters priorities", async ({
    page,
    taskListPage,
    runMarker,
  }) => {
    const defaultTitle = `${runMarker}-default`;
    const editedTitle = `${runMarker}-high-edited`;
    const highTitle = `${runMarker}-high`;
    const mediumTitle = `${runMarker}-medium`;
    const lowTitle = `${runMarker}-low`;

    await taskListPage.createTask(defaultTitle, `${runMarker} default priority`);
    await taskListPage.createTask(editedTitle, `${runMarker} editable priority`, "high");
    await taskListPage.createTask(highTitle, `${runMarker} high priority`, "high");
    await taskListPage.createTask(mediumTitle, `${runMarker} medium priority`, "medium");
    await taskListPage.createTask(lowTitle, `${runMarker} low priority`, "low");

    await expect(taskListPage.taskCard(defaultTitle).getByText("優先度: medium")).toBeVisible();
    await expect(taskListPage.taskCard(editedTitle).getByText("優先度: high")).toBeVisible();
    await taskListPage.editTask(
      editedTitle,
      `${editedTitle}-low`,
      `${runMarker} editable priority`,
      "low",
    );
    const editedLowTitle = `${editedTitle}-low`;
    await expect(taskListPage.taskCard(editedLowTitle).getByText("優先度: low")).toBeVisible();

    await taskListPage.search(runMarker);
    await taskListPage.filterByPriority("high");
    await expect(taskListPage.taskCard(highTitle)).toBeVisible();
    await expect(taskListPage.taskCard(defaultTitle)).toHaveCount(0);
    await expect(page.getByLabel("タイトル・説明で検索")).toHaveValue(runMarker);

    await taskListPage.filterByPriority("medium");
    await expect(taskListPage.taskCard(defaultTitle)).toBeVisible();
    await expect(taskListPage.taskCard(mediumTitle)).toBeVisible();
    await expect(taskListPage.taskCard(highTitle)).toHaveCount(0);

    await taskListPage.filterByPriority("low");
    await expect(taskListPage.taskCard(editedLowTitle)).toBeVisible();
    await expect(taskListPage.taskCard(lowTitle)).toBeVisible();
    await expect(taskListPage.taskCard(mediumTitle)).toHaveCount(0);

    await taskListPage.filterByPriority("all");
    await expect(taskListPage.taskCard(defaultTitle)).toBeVisible();
    await expect(taskListPage.taskCard(highTitle)).toBeVisible();
    await expect(taskListPage.taskCard(mediumTitle)).toBeVisible();
    await expect(taskListPage.taskCard(lowTitle)).toBeVisible();
    await expect(taskListPage.taskCard(editedLowTitle)).toBeVisible();
    await expect(page.getByLabel("タイトル・説明で検索")).toHaveValue(runMarker);
  });
});
