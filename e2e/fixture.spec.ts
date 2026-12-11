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
        // PinnedSteps crossfades its media as the steps scroll past, on purpose.
        if (el.closest('[data-am-step-media]')) continue;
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

  test.describe('logo marquee', () => {
    const logos = (page: Page) => page.getByTestId('logos');
    const track = (page: Page) => logos(page).locator('[data-am-marquee-track]');
    const offset = (page: Page) =>
      track(page).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

    async function moves(page: Page): Promise<boolean> {
      const before = await offset(page);
      await page.waitForTimeout(200);
      return (await offset(page)) !== before;
    }

    const list = `
      - list "Teams building on Acme Cloud":
        - listitem:
          - img "Sample Freight"
        - listitem:
          - img "Demo Bank"
        - listitem:
          - img "Placeholder Labs"
        - listitem:
          - img "Example Air"
        - listitem:
          - img "Mock Media"
        - listitem:
          - img "Fictional Foods"
    `;

    test.describe('with full motion', () => {
      test.use({ reducedMotion: 'no-preference' });

      test('moves, exposes one list, and the button pauses it', async ({ page }) => {
        await openHydrated(page);
        // Keep the pointer away from the strip: hovering pauses it.
        await page.mouse.move(0, 0);

        await expect.poll(() => moves(page)).toBe(true);
        await expect(logos(page)).toMatchAriaSnapshot(list);
        await expect(logos(page).getByRole('button', { name: 'Pause logos' })).toBeVisible();

        await logos(page).getByRole('button', { name: 'Pause logos' }).click();
        await expect(logos(page).getByRole('button', { name: 'Play logos' })).toBeVisible();
        expect(await moves(page)).toBe(false);

        await logos(page).getByRole('button', { name: 'Play logos' }).click();
        await expect.poll(() => moves(page)).toBe(true);
      });

      test('pauses while the pointer is over the logos', async ({ page }) => {
        await openHydrated(page);
        await page.mouse.move(0, 0);
        await expect.poll(() => moves(page)).toBe(true);

        const box = await logos(page).locator('[data-am-marquee-viewport]').boundingBox();
        if (!box) throw new Error('Marquee is not rendered');
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        expect(await moves(page)).toBe(false);
      });
    });

    test.describe('with prefers-reduced-motion: reduce', () => {
      test.use({ reducedMotion: 'reduce' });

      test('is a static list with every logo on screen and no button', async ({ page }) => {
        await openHydrated(page);
        await page.mouse.move(0, 0);

        expect(await moves(page)).toBe(false);
        await expect(logos(page)).toMatchAriaSnapshot(list);
        await expect(logos(page).getByRole('button')).toHaveCount(0);
        await expectAllLogosInView(page);
      });
    });

    test.describe('with JavaScript disabled', () => {
      test.use({ javaScriptEnabled: false });

      test('shows every logo, unclipped', async ({ page }) => {
        await page.goto(FIXTURE_URL);
        await expectAllLogosInView(page);
      });
    });

    /** Every logo lies inside the strip's visible area, so none is clipped. */
    async function expectAllLogosInView(page: Page) {
      const viewport = await logos(page).locator('[data-am-marquee-viewport]').boundingBox();
      if (!viewport) throw new Error('Marquee is not rendered');
      const images = await logos(page).getByRole('img').all();
      expect(images).toHaveLength(6);
      for (const image of images) {
        const box = await image.boundingBox();
        expect(box?.x).toBeGreaterThanOrEqual(viewport.x);
        expect((box?.x ?? Infinity) + (box?.width ?? 0)).toBeLessThanOrEqual(
          viewport.x + viewport.width,
        );
      }
    }
  });

  test.describe('parallax media', () => {
    const frame = (page: Page) => page.getByTestId('parallax');
    const layer = (page: Page) => frame(page).locator('[data-am-parallax-layer]');

    /** The layer's vertical offset, and whether it still covers the whole frame. */
    const measure = (page: Page) =>
      layer(page).evaluate((el) => {
        const outer = (el.parentElement as HTMLElement).getBoundingClientRect();
        const inner = el.getBoundingClientRect();
        return {
          offset: new DOMMatrix(getComputedStyle(el).transform).m42,
          covers: inner.top <= outer.top + 0.5 && inner.bottom >= outer.bottom - 0.5,
        };
      });

    test.describe('with full motion', () => {
      test.use({ reducedMotion: 'no-preference' });

      test('drifts with the scroll position and never uncovers the frame', async ({ page }) => {
        await openHydrated(page);
        const offsets: number[] = [];
        for (const block of ['end', 'center', 'start'] as const) {
          await frame(page).evaluate((el, b) => {
            el.scrollIntoView({ block: b });
          }, block);
          await page.waitForTimeout(100);
          const { offset, covers } = await measure(page);
          expect(covers).toBe(true);
          offsets.push(offset);
        }
        expect(offsets[0]).toBeLessThan(offsets[1] as number);
        expect(offsets[1]).toBeLessThan(offsets[2] as number);
      });
    });

    test.describe('with prefers-reduced-motion: reduce', () => {
      test.use({ reducedMotion: 'reduce' });

      test('is still while the page scrolls', async ({ page }) => {
        await openHydrated(page);
        await scrollThroughPage(page);
        await expect(layer(page)).toHaveCSS('transform', 'none');
      });
    });

    test.describe('with JavaScript disabled', () => {
      test.use({ javaScriptEnabled: false });

      test('shows the image covering its frame', async ({ page }) => {
        await page.goto(FIXTURE_URL);
        const image = page.getByRole('img', { name: 'Illustrated hills under an orange sun' });
        await expect(image).toBeVisible();
        const outer = await frame(page).boundingBox();
        const inner = await image.boundingBox();
        expect(inner?.y).toBeLessThanOrEqual(outer?.y ?? 0);
        expect((inner?.y ?? 0) + (inner?.height ?? 0)).toBeGreaterThanOrEqual(
          (outer?.y ?? 0) + (outer?.height ?? 0),
        );
      });
    });
  });

  test.describe('pinned steps', () => {
    const steps = (page: Page) => page.getByTestId('steps');
    const opacities = (page: Page) =>
      steps(page)
        .locator('[data-am-step-media]')
        .evaluateAll((media) => media.map((m) => getComputedStyle(m).opacity));
    const scrollToStep = (page: Page, index: number) =>
      steps(page)
        .locator('[data-am-step-text]')
        .nth(index)
        .evaluate((el) => {
          el.scrollIntoView({ block: 'center' });
        });

    const order = `
      - heading "Connect a data source" [level=3]
      - paragraph: Point Acme Cloud at a database or a spreadsheet. Nothing is copied until you say so.
      - figure "Data source settings"
      - heading "Build a form" [level=3]
      - paragraph: Drag fields onto a form. Each one maps to a column, with validation you can read.
      - figure "Form builder"
      - heading "Share it with your team" [level=3]
      - paragraph: Publish the form to a group. Everyone signs in with the accounts they already have.
      - figure "Sharing settings"
    `;

    /** Each step's media sits below its own text, fully visible. */
    async function expectInline(page: Page) {
      const texts = await steps(page).locator('[data-am-step-text]').all();
      const media = await steps(page).locator('[data-am-step-media]').all();
      for (const [index, text] of texts.entries()) {
        const textBox = await text.boundingBox();
        const mediaBox = await media[index]?.boundingBox();
        expect(mediaBox?.y).toBeGreaterThan((textBox?.y ?? 0) + (textBox?.height ?? 0));
        await expect(media[index] ?? text).toHaveCSS('opacity', '1');
      }
    }

    test.describe('with full motion', () => {
      test.use({ reducedMotion: 'no-preference' });

      test('reads in order, and shows the media of the current step', async ({ page }) => {
        await openHydrated(page);
        await expect(steps(page)).toMatchAriaSnapshot(order);

        for (const [index, expected] of [
          ['1', '0', '0'],
          ['0', '1', '0'],
          ['0', '0', '1'],
        ].entries()) {
          await scrollToStep(page, index);
          await expect.poll(() => opacities(page)).toEqual(expected);
        }
      });

      test('scrolls natively: the page moves exactly as far as the wheel says', async ({
        page,
      }) => {
        await openHydrated(page);
        await scrollToStep(page, 0);
        const before = await page.evaluate(() => window.scrollY);
        await page.mouse.wheel(0, 300);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before + 300);
      });
    });

    test.describe('with prefers-reduced-motion: reduce', () => {
      test.use({ reducedMotion: 'reduce' });

      test('puts each step’s media under its text', async ({ page }) => {
        await openHydrated(page);
        await expectInline(page);
      });
    });

    test.describe('with JavaScript disabled', () => {
      test.use({ javaScriptEnabled: false });

      test('reads in order, with each step’s media under its text', async ({ page }) => {
        await page.goto(FIXTURE_URL);
        await expect(steps(page)).toMatchAriaSnapshot(order);
        await expectInline(page);
      });
    });
  });

  test.describe('interactive diagram', () => {
    const diagram = (page: Page) => page.getByTestId('diagram');
    const labels = ['Browser', 'Edge cache', 'App server', 'Database'];
    const activeDetails = (page: Page) =>
      diagram(page)
        .locator('li[data-active]')
        .evaluateAll((items) => items.map((li) => li.querySelector('strong')?.textContent));

    test('every region is reachable by keyboard, and focus matches hover', async ({ page }) => {
      await openHydrated(page);
      await diagram(page).scrollIntoViewIfNeeded();
      await page.getByRole('heading', { name: 'Where your data goes' }).click();

      for (const label of labels) {
        await page.keyboard.press('Tab');
        const region = diagram(page).getByRole('button', { name: label });
        await expect(region).toBeFocused();
        await expect.poll(() => activeDetails(page)).toEqual([label]);
      }

      await page.keyboard.press('Tab');
      await expect.poll(() => activeDetails(page)).toEqual([]);

      for (const label of labels) {
        await diagram(page).getByRole('button', { name: label }).hover();
        await expect.poll(() => activeDetails(page)).toEqual([label]);
      }
    });

    test('passes axe while a region is highlighted', async ({ page }) => {
      await openHydrated(page);
      await diagram(page).getByRole('button', { name: 'App server' }).focus();
      const results = await new AxeBuilder({ page }).include('.architecture').analyze();
      expect(results.violations).toEqual([]);
    });

    test.describe('with JavaScript disabled', () => {
      test.use({ javaScriptEnabled: false });

      test('shows the diagram as an image group with every detail listed', async ({ page }) => {
        await page.goto(FIXTURE_URL);
        await expect(diagram(page)).toMatchAriaSnapshot(`
          - figure "How a form submission travels, sample architecture":
            - group "How a form submission travels, sample architecture":
              - img "Browser"
              - img "Edge cache"
              - img "App server"
              - img "Database"
            - text: How a form submission travels, sample architecture
            - list:
              - listitem:
                - strong: Browser
                - text: Loads the form and sends each submission over HTTPS.
              - listitem:
                - strong: Edge cache
                - text: Serves the form itself from the nearest region.
              - listitem:
                - strong: App server
                - text: Checks each submission against the form’s rules.
              - listitem:
                - strong: Database
                - text: Stores submissions in the workspace’s home region.
        `);
        await expect(diagram(page).getByRole('button')).toHaveCount(0);
      });
    });
  });

  test.describe('lottie player', () => {
    const player = (page: Page) => page.getByTestId('lottie');
    const name = 'An orange status light rising and falling while a deploy runs';

    test.describe('with full motion', () => {
      test.use({ reducedMotion: 'no-preference' });

      test('loads the player only near the viewport, from this site, then plays', async ({
        page,
      }) => {
        const requests: string[] = [];
        page.on('request', (request) => requests.push(request.url()));
        await openHydrated(page);
        expect(requests.filter((url) => url.endsWith('.wasm'))).toEqual([]);

        await player(page).scrollIntoViewIfNeeded();
        await expect(player(page)).toHaveAttribute('data-playing', '', { timeout: 10_000 });
        const origin = new URL(page.url()).origin;
        const wasm = requests.filter((url) => url.endsWith('.wasm'));
        expect(wasm).toHaveLength(1);
        expect(wasm.every((url) => url.startsWith(origin))).toBe(true);
        await expect(player(page).getByRole('img', { name })).toBeVisible();
      });

      test('the button pauses it, and scrolling away pauses it too', async ({ page }) => {
        await openHydrated(page);
        await player(page).scrollIntoViewIfNeeded();
        await expect(player(page)).toHaveAttribute('data-playing', '', { timeout: 10_000 });

        await page.evaluate(() => {
          window.scrollTo(0, 0);
        });
        await expect(player(page)).not.toHaveAttribute('data-playing');

        await player(page).scrollIntoViewIfNeeded();
        await expect(player(page)).toHaveAttribute('data-playing', '');
        await player(page).getByRole('button', { name: 'Pause animation' }).click();
        await expect(player(page)).not.toHaveAttribute('data-playing');
        await expect(player(page).getByRole('button', { name: 'Play animation' })).toBeVisible();
      });
    });

    test.describe('with prefers-reduced-motion: reduce', () => {
      test.use({ reducedMotion: 'reduce' });

      test('stays still until the play button is pressed', async ({ page }) => {
        await openHydrated(page);
        await player(page).scrollIntoViewIfNeeded();
        const play = player(page).getByRole('button', { name: 'Play animation' });
        await expect(play).toBeVisible();
        await expect(player(page).locator('canvas')).toBeAttached({ timeout: 10_000 });
        await page.waitForTimeout(500);
        await expect(player(page)).not.toHaveAttribute('data-playing');

        await play.click();
        await expect(player(page)).toHaveAttribute('data-playing', '');
      });
    });

    test.describe('with JavaScript disabled', () => {
      test.use({ javaScriptEnabled: false });

      test('shows the poster in a sized frame, with its text alternative', async ({ page }) => {
        await page.goto(FIXTURE_URL);
        await expect(player(page).getByRole('img', { name })).toBeAttached();
        await expect(player(page).locator('[data-am-lottie-poster] img')).toBeVisible();
        await expect(player(page).getByRole('button')).toHaveCount(0);
        const box = await player(page).boundingBox();
        expect(box?.height).toBeGreaterThan(0);
        expect(box?.height).toBeCloseTo(box?.width ?? 0, 0);
      });
    });
  });

  test.describe('drawn chart', () => {
    const name = 'Weekly active builders, sample data';
    const description =
      'Weekly active builders rise steadily from about 20 in January to about 60 in June.';

    /** Dash patterns left on the chart's strokes; empty means fully drawn as authored. */
    const dashes = (page: Page) =>
      page
        .getByTestId('growth-chart')
        .locator('path')
        .evaluateAll((paths) =>
          paths.map((path) => getComputedStyle(path).strokeDasharray).filter((d) => d !== 'none'),
        );

    test.describe('with full motion', () => {
      test.use({ reducedMotion: 'no-preference' });

      test('is an image with a name and description, drawn in on scroll', async ({ page }) => {
        await openHydrated(page);
        const chart = page.getByRole('img', { name });
        await expect(chart).toHaveAccessibleDescription(description);

        // Below the fold, the strokes wait to be drawn.
        expect(await dashes(page)).toHaveLength(2);

        await chart.scrollIntoViewIfNeeded();
        await expect.poll(() => dashes(page), { timeout: 5000 }).toEqual([]);
      });
    });

    test.describe('with prefers-reduced-motion: reduce', () => {
      test.use({ reducedMotion: 'reduce' });

      test('is fully drawn without scrolling', async ({ page }) => {
        await openHydrated(page);
        expect(await dashes(page)).toEqual([]);
      });
    });

    test.describe('with JavaScript disabled', () => {
      test.use({ javaScriptEnabled: false });

      test('is fully drawn, with its name and description', async ({ page }) => {
        await page.goto(FIXTURE_URL);
        const chart = page.getByRole('img', { name });
        await expect(chart).toHaveAccessibleDescription(description);
        await expect(chart.locator('path').first()).toHaveCSS('stroke-dasharray', 'none');
        await expect(chart.locator('path').last()).toHaveCSS('stroke-dasharray', 'none');
      });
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
