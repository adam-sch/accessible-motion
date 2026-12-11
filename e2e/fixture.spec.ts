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
 * - any element that is painted visible on screen and later painted
 *   transparent, which is what a "flash" of server-rendered content is.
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

    // Sample what is actually painted: once per frame, note every on-screen
    // element that has been fully visible, and flag it if a later frame shows
    // it transparent. Style changes that are undone within the same frame
    // (ScrollTrigger measuring during a refresh) are never painted, so they
    // don't count.
    const seenVisible = new WeakSet<Element>();
    const sample = () => {
      for (const el of document.querySelectorAll('main *')) {
        const { top, bottom } = el.getBoundingClientRect();
        if (bottom <= 0 || top >= window.innerHeight) continue;
        const { opacity } = getComputedStyle(el);
        if (opacity === '1') seenVisible.add(el);
        else if (opacity === '0' && seenVisible.has(el)) {
          probes.hiddenWhileOnScreen.push(el.textContent.trim().slice(0, 40));
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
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
      // Hold the app script back, as a real network would, so the
      // server-rendered page is painted before hydration.
      await page.route('**/assets/*.js', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await route.continue();
      });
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

  test.describe('split headline', () => {
    test.use({ reducedMotion: 'no-preference' });

    const name = 'Built for the second year, not just the first week';

    test('reads as one heading while split, and passes axe', async ({ page }) => {
      await openHydrated(page);
      const heading = page.getByTestId('story-title');

      // Below the fold: split into hidden words, ready to animate.
      await expect(heading.locator('[aria-hidden="true"]').first()).toBeAttached();
      await expect(heading).toMatchAriaSnapshot(`- heading "${name}" [level=2]`);
      const results = await new AxeBuilder({ page }).include('.story').analyze();
      expect(results.violations).toEqual([]);

      await heading.scrollIntoViewIfNeeded();

      // Back to the server-rendered markup once it has animated.
      await expect(heading).toHaveJSProperty('innerHTML', `<span>${name}</span>`);
      await expect(heading).toMatchAriaSnapshot(`- heading "${name}" [level=2]`);
    });
  });

  test.describe('statistics', () => {
    test.use({ reducedMotion: 'no-preference' });

    const finalValues = `
      - term: Teams onboarded
      - definition: 1,200+
      - term: Median setup time
      - definition: 14 min
      - term: Uptime last quarter
      - definition: 99.95%
    `;

    test('screen readers get only the final values, even mid-count', async ({ page }) => {
      await openHydrated(page);
      const stats = page.getByTestId('stats');
      const digits = stats.locator('dd [aria-hidden="true"] > :last-child').first();
      await expect(digits).toHaveText('0+');

      await stats.scrollIntoViewIfNeeded();
      await expect(digits).not.toHaveText('0+');
      await expect(digits).not.toHaveText('1,200+');

      await expect(stats).toMatchAriaSnapshot(finalValues);
      await expect(digits).toHaveText('1,200+');
      await expect(stats).toMatchAriaSnapshot(finalValues);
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
      await expect(page.getByTestId('stats')).toMatchAriaSnapshot(`
        - definition: 1,200+
        - definition: 14 min
        - definition: 99.95%
      `);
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
