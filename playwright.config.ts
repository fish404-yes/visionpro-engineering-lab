import { defineConfig, devices } from '@playwright/test';

const origin = 'http://127.0.0.1:4173';
const channel = process.env.LAB_BROWSER_CHANNEL;

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
    ...(channel ? { channel } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node tests/serve-dist.mjs',
    url: `${origin}/visionpro-engineering-lab/`,
    reuseExistingServer: false,
  },
});
