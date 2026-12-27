import { randomUUID } from "node:crypto";
import { expect, test as base } from "@playwright/test";
import { LoginPage } from "../pages/login-page.js";
import { TaskListPage } from "../pages/task-list-page.js";

type Fixtures = {
  loginPage: LoginPage;
  taskListPage: TaskListPage;
  runMarker: string;
};

const requiredEnvironment = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set for E2E tests`);
  return value;
};

export const seedUsername = requiredEnvironment("SEED_USERNAME");
export const seedPassword = requiredEnvironment("SEED_PASSWORD");
export const seedUserId = requiredEnvironment("SEED_USER_ID");
export const jwtSecret = requiredEnvironment("JWT_SECRET");

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  taskListPage: async ({ page }, use) => use(new TaskListPage(page)),
  runMarker: async ({ request }, use) => {
    const marker = `e2e-${randomUUID()}`;
    await use(marker);

    const login = await request.post("/api/auth/login", {
      data: { username: seedUsername, password: seedPassword },
    });
    if (login.status() !== 204) {
      throw new Error(`E2E cleanup login failed with HTTP ${login.status()}`);
    }

    const response = await request.get(`/api/tasks?search=${encodeURIComponent(marker)}`);
    if (!response.ok()) {
      throw new Error(`E2E cleanup task search failed with HTTP ${response.status()}`);
    }
    const result = (await response.json()) as {
      items: Array<{ taskId: string }>;
    };
    for (const task of result.items) {
      const deletion = await request.delete(`/api/tasks/${task.taskId}`);
      if (deletion.status() !== 204 && deletion.status() !== 404) {
        throw new Error(`E2E cleanup failed for task ${task.taskId}: HTTP ${deletion.status()}`);
      }
    }
  },
});

export { expect };
