import { defineConfig } from '@playwright/test';

// The tests drive an already running, seeded application (`docker compose up`).
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    // Set PW_CHANNEL=msedge or chrome to use an installed browser.
    channel: process.env.PW_CHANNEL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
