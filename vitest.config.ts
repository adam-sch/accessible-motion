import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Both projects run in a real Chromium, because animation code depends on
// layout, scrolling and media queries that jsdom doesn't implement.
function chromium() {
  return {
    enabled: true,
    headless: true,
    provider: playwright(),
    instances: [{ browser: 'chromium' as const }],
  };
}

// `pnpm test` runs the two projects one after the other, in separate
// processes. Run together they share browser state (emulated media from the
// Chrome DevTools Protocol, viewport size), and scroll-triggered tests in one
// project would see the other's settings.
export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        // Pre-bundle up front; discovering a dependency mid-run reloads the
        // browser and fails the run on a cold cache, as in CI.
        optimizeDeps: {
          include: [
            'react-dom/server',
            'gsap',
            'gsap/ScrollTrigger',
            'gsap/SplitText',
            'gsap/DrawSVGPlugin',
            '@lottiefiles/dotlottie-react',
            '@gsap/react',
          ],
        },
        test: {
          name: 'unit',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['./vitest.setup.ts'],
          browser: chromium(),
        },
      },
      {
        // Runs every story as a test: its play function (interaction test)
        // and an axe scan from the a11y addon.
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        test: {
          name: 'storybook',
          browser: chromium(),
        },
      },
    ],
  },
});
