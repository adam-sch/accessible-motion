import { defineConfig, devices } from '@playwright/test';

const CI = Boolean(process.env.CI);

// Fixed, uncommon ports, and never reuse a server that is already running:
// a stale server from another checkout would test the wrong build.
export const FIXTURE_URL = 'http://localhost:4791';
export const STORYBOOK_URL = 'http://localhost:4792';
export const DEMO_URL = 'http://localhost:4793';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : 1,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Requires `pnpm build:fixture` first.
      command: 'pnpm exec vite preview --config fixtures/vite.config.ts',
      url: FIXTURE_URL,
      reuseExistingServer: false,
    },
    {
      // Requires `pnpm build-storybook` first.
      command: 'pnpm exec vite preview --outDir storybook-static --port 4792 --strictPort',
      url: STORYBOOK_URL,
      reuseExistingServer: false,
    },
    {
      // Requires `pnpm build:demo` first.
      // Rooted in demo/, so it doesn't share Vite's per-project lock with the
      // Storybook server.
      command: 'pnpm exec vite preview demo --outDir out --port 4793 --strictPort',
      url: DEMO_URL,
      reuseExistingServer: false,
    },
  ],
});
