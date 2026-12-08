import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "hosting-clock-browser.spec.mjs",
  timeout: 45_000,
  workers: 1,
  reporter: "line",
  use: {
    ...devices["Pixel 7"],
    locale: "zh-CN",
    baseURL: "http://127.0.0.1:41719",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node ../serve.mjs 41719 --no-open",
    url: "http://127.0.0.1:41719/",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
