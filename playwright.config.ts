import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3107',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run start -- -p 3107 -H localhost',
    url: 'http://localhost:3107',
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      NEXT_PUBLIC_DEMO_OTP_ENABLED: 'true',
      SESSION_SECRET: 'playwright-test-session-secret-32-chars-min',
    },
  },
});
