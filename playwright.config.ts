import { defineConfig, devices } from "@playwright/test";

// MOCK_API=1 runs the API tests against a local copy of fakestoreapi.com (used in CI, where the real site returns 403)
const useMockApi: boolean = process.env.MOCK_API === "1";
const MOCK_API_URL: string = "http://127.0.0.1:4010";
if (useMockApi) {
  process.env.API_BASE_URL = MOCK_API_URL; // Takes priority over API_BASE_URL in .env
}

export default defineConfig({
  timeout: 30 * 1000, //30000 ms(30 secs)
  testDir: "./tests",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ["list"], // Detailed console output
    ...(process.env.CI ? [["github"] as const] : []), // Show failures as annotations on the GitHub run page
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
    headless: false,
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
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    /*
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    }
    */
  ],
});
