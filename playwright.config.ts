import { defineConfig, devices } from "@playwright/test";
import type { Project } from "@playwright/test";
import dotenv from "dotenv";

// Real environment variables win over .env, and .env wins over the defaults in .env.example,
// so a fresh checkout or container without a .env still has every setting
dotenv.config({ path: [".env", ".env.example"], quiet: true });

// MOCK_API=1 runs the API tests against a local copy of fakestoreapi.com (used in CI, where the real site returns 403 or drops connections)
const useMockApi: boolean = process.env.MOCK_API === "1";
const MOCK_API_URL: string = "http://127.0.0.1:4010";
if (useMockApi) {
  process.env.API_BASE_URL = MOCK_API_URL; // Takes priority over API_BASE_URL in .env
}

// PW_BROWSER selects the browser: chromium (default), firefox, webkit or all
const allProjects: Project[] = [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  { name: "webkit", use: { ...devices["Desktop Safari"] } },
];
const browser: string = process.env.PW_BROWSER || "chromium";
const projects: Project[] = allProjects.filter((project: Project) => browser === "all" || project.name === browser);
if (projects.length === 0) {
  throw new Error(`PW_BROWSER="${browser}" is not supported. Use chromium, firefox, webkit or all.`);
}

export default defineConfig({
  timeout: 60 * 1000, // Must exceed the 30 s that the homePage fixture allows for a store's bot-check page
  expect: { timeout: process.env.CI ? 10 * 1000 : 5 * 1000 }, // The hosted demo store can respond slowly to CI
  testDir: "./tests",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ["list"], // Detailed console output
    ...(process.env.GITHUB_ACTIONS ? [["github"] as const] : []), // Show failures as annotations on the GitHub run page
    //['line'],                         // One-line progress output
    //['dot'],                          // Minimal console output
    ["html", { open: "never", outputFolder: "reports" }], // HTML Report
    //['json', { outputFile: 'reports/results.json' }], // JSON Report
    ["junit", { outputFile: "reports/results.xml" }], // JUnit XML Report
    ["./utils/CustomReporter.ts"], // Custom reporter
    ["allure-playwright", { outputFolder: "allure-results" }], // Allure Report
  ],
  use: {
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    headless: true,
    viewport: { width: 1280, height: 720 }, // Set default viewport size for consistency
    ignoreHTTPSErrors: true, // Ignore SSL errors if necessary
    permissions: ["geolocation"], // Set necessary permissions for geolocation-based tests
  },
  webServer: useMockApi
    ? {
        command: "node api/mock/server.ts",
        url: `${MOCK_API_URL}/products`,
        env: { MOCK_API_PORT: new URL(MOCK_API_URL).port },
        reuseExistingServer: false,
      }
    : undefined,
  grep: /@master/,
  projects,
});
