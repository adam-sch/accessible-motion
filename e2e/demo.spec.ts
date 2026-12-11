import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

import { DEMO_URL } from '../playwright.config';
import { expectReadable, scrollThroughPage, unfinishedElements } from './utils';

// The Next.js demo page, built as a static export with the library's build
// output, the way a site would use the package.

const TEXT = 'main :is(h1, h2, h3, p, li, dt, dd)';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(DEMO_URL);
  await page.waitForLoadState('networkidle');
  return errors;
}

test.describe('Next.js demo page', () => {
  test('hydrates without errors and passes axe', async ({ page }) => {
    const errors = await open(page);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('loads the Lottie player only once its animation is near', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await open(page);
    expect(requests.filter((url) => url.endsWith('.wasm'))).toEqual([]);

    const player = page.locator('[data-am-lottie]');
    await player.scrollIntoViewIfNeeded();
    await expect(player).toHaveAttribute('data-playing', '', { timeout: 10_000 });
    const wasm = requests.filter((url) => url.endsWith('.wasm'));
    expect(wasm).toEqual([`${DEMO_URL}/dotlottie-player.wasm`]);
  });

  test.describe('with full motion', () => {
    test.use({ reducedMotion: 'no-preference' });

    test('ends with every element in its final state after scrolling through', async ({ page }) => {
      await open(page);
      await scrollThroughPage(page);
      await expect.poll(() => unfinishedElements(page), { timeout: 5000 }).toEqual([]);
    });
  });

  test.describe('with prefers-reduced-motion: reduce', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows every element in its final state, and the animation stays still', async ({
      page,
    }) => {
      await open(page);
      expect(await unfinishedElements(page)).toEqual([]);
      await scrollThroughPage(page);
      expect(await unfinishedElements(page)).toEqual([]);
      await expect(page.locator('[data-am-lottie]')).not.toHaveAttribute('data-playing');
    });
  });

  test.describe('with JavaScript disabled', () => {
    test.use({ javaScriptEnabled: false });

    test('all content is readable', async ({ page }) => {
      await page.goto(DEMO_URL);
      await expectReadable(await page.locator(TEXT).all());
    });
  });

  test('all content is readable, and passes axe, when the scripts fail to load', async ({
    page,
  }) => {
    await page.route('**/_next/static/**/*.js', (route) => route.abort());
    await page.goto(DEMO_URL);

    await expectReadable(await page.locator(TEXT).all());
    expect(await unfinishedElements(page)).toEqual([]);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
