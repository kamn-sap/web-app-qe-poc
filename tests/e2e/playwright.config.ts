import { defineConfig } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:5173";
const video = process.env.E2E_VIDEO === "on" ? "on" : "retain-on-failure";

export default defineConfig({
  testDir: "./specs",
  globalSetup: "./global-setup.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 5_000 },
  outputDir: "artifacts/test-results",
  reporter: [
    ["list"],
    ["junit", { outputFile: "artifacts/junit.xml" }],
    ["html", { outputFolder: "artifacts/html-report", open: "never" }],
  ],
  use: {
    baseURL,
    screenshot: "only-on-failure",
    video,
    trace: "retain-on-failure",
  },
});
