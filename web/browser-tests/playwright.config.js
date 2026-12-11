import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 60_000,
  testMatch: /.*\.spec\.js/,
  use: {
    baseURL: "http://127.0.0.1:4185",
    video: "retain-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } } },
    ...(process.env.FALOWEN_TEST_WEBKIT ? [
      { name: "webkit-desktop", testMatch: /(?:sound|reference-bank|c1-story-adventure|a1-day-one-story|a1-focused-stories|b1-focused-stories)\.spec\.js/, use: { ...devices["Desktop Safari"] } },
      { name: "webkit-iphone", testMatch: /(?:sound|reference-bank|c1-story-adventure|a1-day-one-story|a1-focused-stories|b1-focused-stories)\.spec\.js/, use: { ...devices["iPhone 15"] } },
    ] : []),
  ],
  webServer: {
    reuseExistingServer: !process.env.CI,
    command: "npx vite --host 127.0.0.1 --port 4185 --strictPort",
    cwd: new URL("../", import.meta.url).pathname,
    url: "http://127.0.0.1:4185/browser-tests/movement.html",
  },
});
