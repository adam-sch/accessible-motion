import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { FIXTURE_URL } from '../playwright.config';
import { expectReadable, scrollThroughPage, unfinishedElements } from './utils';

const TEXT = 'main :is(h1, h2, h3, p, li, dt, dd, a)';

interface Probes {
  layoutShift: number;
  hiddenWhileOnScreen: string[];
}

/**
 * Records, from the very first byte of the page:
 * - the cumulative layout shift score, and
 * - any element that is made transparent while it is on screen, which is
 *   what a "flash" of server-rendered content looks like.
 */
async function installProbes(page: Page) {
  await page.addInitScript(() => {
    const probes: Probes = { layoutShift: 0, hiddenWhileOnScreen: [] };
    Object.assign(window, { probes });

    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[]) {
        if (!entry.hadRecentInput) probes.layoutShift += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });

    new MutationObserver((records) => {
      for (const { target } of records) {
        if (!(target instanceof HTMLElement) || target.style.opacity !== '0') continue;
        if (target.getBoundingClientRect().top < window.innerHeight) {
          probes.hiddenWhileOnScreen.push(target.textContent.trim().slice(0, 40));
        }
      }
    }).observe(document, { attributes: true, attributeFilter: ['style'], subtree: true });
  });
}

function readProbes(page: Page): Promise<Probes> {
  return page.evaluate(() => (window as unknown as { probes: Probes }).probes);
}

async function openHydrated(page: Page) {
  await page.goto(FIXTURE_URL);
  await expect(page.locator('html[data-hydrated="true"]')).toBeAttached();
}

test.describe('server-rendered fixture page', () => {
  test('hydrates without errors and passes axe', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await openHydrated(page);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test.describe('with full motion', () => {
    test.use({ reducedMotion: 'no-preference' });

    test('animates content below the fold without a flash or layout shift', async ({ page }) => {
      await installProbes(page);
      await openHydrated(page);

      // Content on screen at load is left alone...
      expect(await unfinishedElements(page, '[data-testid="hero"]')).toEqual([]);
      // ...and content below the fold is ready to animate in.
      const items = page.getByTestId('features').getByRole('listitem');
      await expect(items.first()).toHaveCSS('opacity', '0');

      await scrollThroughPage(page);
      await expect.poll(() => unfinishedElements(page), { timeout: 5000 }).toEqual([]);

      const probes = await readProbes(page);
      expect(probes.hiddenWhileOnScreen).toEqual([]);
      expect(probes.layoutShift).toBe(0);
    });
  });

  test.describe('with prefers-reduced-motion: reduce', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows every element in its final state, without scrolling', async ({ page }) => {
      await installProbes(page);
      await openHydrated(page);

      expect(await unfinishedElements(page)).toEqual([]);
      await scrollThroughPage(page);
      expect(await unfinishedElements(page)).toEqual([]);

      const probes = await readProbes(page);
      expect(probes.hiddenWhileOnScreen).toEqual([]);
      expect(probes.layoutShift).toBe(0);
    });
  });

  test.describe('with JavaScript disabled', () => {
    test.use({ javaScriptEnabled: false });

    test('all content is readable', async ({ page }) => {
      await page.goto(FIXTURE_URL);
      await expectReadable(await page.locator(TEXT).all());
    });
  });

  test('all content is readable when the app script fails to load', async ({ page }) => {
    await page.route('**/assets/*.js', (route) => route.abort());
    await page.goto(FIXTURE_URL);

    await expectReadable(await page.locator(TEXT).all());
    expect(await unfinishedElements(page)).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
