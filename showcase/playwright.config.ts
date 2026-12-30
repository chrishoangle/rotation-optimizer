import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3100);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  timeout: 20_000,
  use: { baseURL: `http://localhost:${port}`, actionTimeout: 5_000, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  // The tests run against the static export, which is what Pages serves.
  webServer: {
    // E2E_PREBUILT=1 tests the export that is already in out/.
    command: `${process.env.E2E_PREBUILT ? "" : "npm run build && "}exec python3 -m http.server ${port} -d out`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    stderr: "ignore",
    timeout: 120_000,
  },
});
