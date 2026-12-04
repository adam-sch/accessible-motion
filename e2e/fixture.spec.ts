import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { FIXTURE_URL } from '../playwright.config';
import { expectReadable, unfinishedElements } from './utils';

const TEXT = 'main :is(h1, h2, h3, p, li, dt, dd, a)';

test.describe('server-rendered fixture page', () => {
  test('hydrates without errors and passes axe', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(FIXTURE_URL);
    await expect(page.locator('html[data-hydrated="true"]')).toBeAttached();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    expect(errors).toEqual([]);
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
