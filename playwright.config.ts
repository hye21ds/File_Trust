import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 20000,
  expect: { timeout: 5000 },
  use: {
    channel: process.env.BROWSER_CHANNEL || "chrome",
    viewport: { width: 1280, height: 900 },
  },
  reporter: "list",
});
