import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion, UNTIL_ANIMATED } from '../../test/browser';
import { CountUp } from './CountUp';

/** Text a screen reader gets: everything outside aria-hidden subtrees. */
function accessibleText(node: Node): string {
  if (node instanceof Element && node.getAttribute('aria-hidden') === 'true') return '';
  if (node instanceof Text) return node.data;
  return Array.from(node.childNodes, accessibleText).join('');
}

/** The digits on screen. */
function displayedText(root: HTMLElement): string {
  return root.querySelector('[aria-hidden="true"] > :last-child')?.textContent ?? '';
}

async function renderCount(ui: React.ReactElement, { belowTheFold = false } = {}) {
  const screen = await render(belowTheFold ? <BelowTheFold>{ui}</BelowTheFold> : ui);
  const root = screen.getByTestId('count').element() as HTMLElement;
  return { screen, root };
}

const stat = <CountUp data-testid="count" value={1200} suffix="+" />;

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('CountUp', () => {
  test('server-renders the final value, once for screen readers and once on screen', () => {
    const html = renderToString(<CountUp value={1200} suffix="+" />);
    const doc = new DOMParser().parseFromString(html, 'text/html');

    expect(accessibleText(doc.body)).toBe('1,200+');
    expect(displayedText(doc.body)).toBe('1,200+');
  });

  test('counts up from zero when it scrolls into view', async () => {
    const { root } = await renderCount(stat, { belowTheFold: true });
    expect(displayedText(root)).toBe('0+');
    expect(ScrollTrigger.getAll()).toHaveLength(1);

    root.scrollIntoView({ block: 'center' });

    await expect.poll(() => displayedText(root), UNTIL_ANIMATED).not.toBe('0+');
    await expect.poll(() => displayedText(root), UNTIL_ANIMATED).toBe('1,200+');
  });

  test('screen readers only ever get the final value', async () => {
    const { root } = await renderCount(stat, { belowTheFold: true });
    expect(accessibleText(root)).toBe('1,200+');

    root.scrollIntoView({ block: 'center' });
    await expect.poll(() => displayedText(root), UNTIL_ANIMATED).not.toBe('0+');

    expect(displayedText(root)).not.toBe('1,200+'); // still counting
    expect(accessibleText(root)).toBe('1,200+');
  });

  test('never resizes or moves while counting', async () => {
    const { root } = await renderCount(
      <CountUp data-testid="count" value={1200} suffix="+" duration={0.4} />,
      { belowTheFold: true },
    );
    const digits = root.querySelector('[aria-hidden="true"] > :last-child') as HTMLElement;
    const finalWidth = root.getBoundingClientRect().width;
    const widths = new Set<number>();
    // Relative to the root, so scrolling doesn't count as movement.
    const offsets = new Set<number>();

    root.scrollIntoView({ block: 'center' });
    await expect
      .poll(() => {
        widths.add(root.getBoundingClientRect().width);
        offsets.add(digits.getBoundingClientRect().left - root.getBoundingClientRect().left);
        return displayedText(root);
      }, UNTIL_ANIMATED)
      .toBe('1,200+');

    expect([...widths]).toEqual([finalWidth]);
    expect(offsets.size).toBe(1);
  });

  test('keeps the final value when already on screen', async () => {
    const { root } = await renderCount(stat);

    expect(displayedText(root)).toBe('1,200+');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('with reduced motion, shows the final value with no counting', async () => {
    await emulateReducedMotion(true);
    const { root } = await renderCount(stat, { belowTheFold: true });

    expect(displayedText(root)).toBe('1,200+');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('jumps to the final value as soon as reduced motion is turned on', async () => {
    const { root } = await renderCount(stat, { belowTheFold: true });
    expect(displayedText(root)).toBe('0+');

    await emulateReducedMotion(true);

    await expect.poll(() => displayedText(root)).toBe('1,200+');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('shows a new value when the prop changes', async () => {
    const { screen, root } = await renderCount(stat);

    await screen.rerender(<CountUp data-testid="count" value={1500} suffix="+" />);

    expect(displayedText(root)).toBe('1,500+');
    expect(accessibleText(root)).toBe('1,500+');
  });

  test('restores the final value and kills its ScrollTrigger on unmount', async () => {
    const { screen, root } = await renderCount(stat, { belowTheFold: true });
    expect(displayedText(root)).toBe('0+');

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(displayedText(root)).toBe('1,200+');
  });
});
