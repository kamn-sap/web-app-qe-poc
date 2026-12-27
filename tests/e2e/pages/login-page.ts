import type { Page } from "@playwright/test";

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto("/");
  }

  async login(username: string, password: string): Promise<void> {
    await this.page.getByLabel("ユーザー名").fill(username);
    await this.page.getByLabel("パスワード").fill(password);
    await this.page.getByRole("button", { name: "ログイン" }).click();
  }

  async expectAuthenticated(username: string): Promise<void> {
    await this.page.getByText(`ログイン中: ${username}`, { exact: true }).waitFor();
  }
}
