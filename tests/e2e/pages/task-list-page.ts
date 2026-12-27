import { expect, type Locator, type Page } from "@playwright/test";

export class TaskListPage {
  constructor(private readonly page: Page) {}

  private get createForm(): Locator {
    return this.page
      .getByRole("heading", { name: "タスクを登録" })
      .locator("xpath=..")
      .locator("form.task-form");
  }

  taskCard(title: string, marker?: string): Locator {
    const card = this.page.locator("li.task-card").filter({
      has: this.page.getByRole("heading", { name: title, exact: true }),
    });
    return marker ? card.filter({ hasText: marker }) : card;
  }

  async createTask(title: string, description: string): Promise<void> {
    const titleInput = this.createForm.getByRole("textbox").nth(0);
    const submit = this.createForm.getByRole("button", { name: "登録" });
    await this.submitTask(title, description);
    await expect(titleInput).toHaveValue("");
    await expect(submit).toBeEnabled();
  }

  async submitTask(title: string, description: string): Promise<void> {
    const titleInput = this.createForm.getByRole("textbox").nth(0);
    const submit = this.createForm.getByRole("button", { name: "登録" });
    await expect(submit).toBeEnabled();
    await titleInput.fill(title);
    await this.createForm.getByRole("textbox").nth(1).fill(description);
    await submit.click();
  }

  async editTask(
    currentTitle: string,
    nextTitle: string,
    nextDescription: string,
  ): Promise<void> {
    const card = this.taskCard(currentTitle);
    await card.getByRole("button", { name: "編集" }).click();
    const form = this.page.locator("form.task-form").nth(1);
    await form.getByRole("textbox").nth(0).fill(nextTitle);
    await form.getByRole("textbox").nth(1).fill(nextDescription);
    await form.getByRole("button", { name: "保存" }).click();
    await expect(this.taskCard(nextTitle)).toBeVisible();
  }

  async deleteTask(title: string): Promise<void> {
    const card = this.taskCard(title);
    this.page.once("dialog", (dialog) => dialog.accept());
    await card.locator(".actions").getByRole("button", { name: "削除" }).click();
  }

  async search(query: string): Promise<void> {
    await this.page.getByRole("textbox", { name: "タイトル・説明で検索" }).fill(query);
    const responsePromise = this.page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname === "/api/tasks" &&
        url.searchParams.get("search") === query &&
        response.request().method() === "GET"
      );
    });
    await this.page.getByRole("button", { name: "検索" }).click();
    const response = await responsePromise;
    if (!response.ok()) {
      throw new Error(`Task search failed with HTTP ${response.status()}`);
    }
  }
}
