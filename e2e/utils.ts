import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Describes every element under `selector` that is not in its final, resting
 * state: partly or fully transparent, or still moved by a transform.
 * Continuous animations, which have no final state, are skipped.
 * Requires page JavaScript (Playwright runs it in the page).
 */
export function unfinishedElements(page: Page, selector = 'main'): Promise<string[]> {
  return page.locator(selector).evaluate((root) => {
    const describe = (el: Element) => {
      const text = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
      return `<${el.tagName.toLowerCase()}> "${text}"`;
    };
    const unfinished: string[] = [];
    // Some motion has no final state: a moving LogoMarquee is either moving
    // or paused, ParallaxMedia's position follows the scroll position, and
    // PinnedSteps shows the current step's media. Their own tests cover them.
    const continuous = [
      '[data-am-marquee-track]',
      '[data-am-marquee-track] *',
      '[data-am-parallax-layer]',
      '[data-am-parallax-layer] *',
      '[data-am-step-media]',
      '[data-am-step-media] *',
    ].join(', ');
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (el.matches(continuous)) continue;
      const style = getComputedStyle(el);
      if (style.opacity !== '1') unfinished.push(`${describe(el)} opacity ${style.opacity}`);
      if (style.transform !== 'none')
        unfinished.push(`${describe(el)} transform ${style.transform}`);
    }
    return unfinished;
  });
}

/**
 * Asserts each element is rendered and fully opaque. Works with JavaScript
 * disabled, unlike `unfinishedElements`.
 */
export async function expectReadable(locators: Locator[]): Promise<void> {
  for (const locator of locators) {
    await expect(locator).toBeVisible();
    await expect(locator).toHaveCSS('opacity', '1');
  }
}

/** Scrolls to the bottom of the page in steps, so every scroll trigger fires. */
export async function scrollThroughPage(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = (page.viewportSize()?.height ?? 720) / 2;
  for (let y = 0; y <= height; y += step) {
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(50);
  }
}
