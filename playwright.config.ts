import { defineConfig, devices } from "@playwright/test";

const DEMO = process.env.DEMO_URL ?? "http://127.0.0.1:3188";
const DOCS = process.env.DOCS_URL ?? "http://127.0.0.1:3288";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "demo",
      testMatch: /demo\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: DEMO },
    },
    {
      name: "docs",
      testMatch: /docs\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: DOCS },
    },
    {
      name: "a11y",
      testMatch: /a11y\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: DEMO },
    },
    {
      name: "responsive",
      testMatch: /responsive\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: DEMO },
    },
    {
      name: "mobile",
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices["Pixel 7"], baseURL: DEMO },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter @ai-experience/demo start",
      url: DEMO,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "pnpm --filter @ai-experience/docs start",
      url: DOCS,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
