import { defineConfig } from '@playwright/test';
import { env } from 'node:process';

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: true,
  workers: 1,
  retries: 0,
  timeout: 15_000,
  reporter: 'list',
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:4174',
    browserName: 'chromium',
    // CI installs Playwright's matching headless shell; local Chrome stays unchanged.
    channel: env.CI ? undefined : 'chrome',
    headless: true,
    viewport: { width: 1280, height: 900 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    // A dedicated port keeps the existing live preview untouched; Vite 8 needs
    // --bypass-lock for a second dev instance of the same workspace.
    command: 'npm run dev -- --host 127.0.0.1 --port 4174 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
