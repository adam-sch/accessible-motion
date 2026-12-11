import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion, UNTIL_ANIMATED } from '../../test/browser';
import { SplitHeadline } from './SplitHeadline';

const TEXT = 'Ship internal tools in an afternoon';

async function renderBelowTheFold(ui: React.ReactNode) {
  const screen = await render(<BelowTheFold>{ui}</BelowTheFold>);
  const heading = screen.getByRole('heading').element() as HTMLHeadingElement;
  return { screen, heading };
}

/** True while the heading is split into animated pieces. */
function isSplit(heading: HTMLElement): boolean {
  return heading.querySelector('[aria-hidden="true"]') !== null;
}

/** Original markup: one span holding a single text node. */
function expectRestored(heading: HTMLElement) {
  expect(heading.innerHTML).toBe(`<span>${TEXT}</span>`);
}

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('SplitHeadline', () => {
  test('server-renders the heading as plain text', () => {
    expect(renderToString(<SplitHeadline>{TEXT}</SplitHeadline>)).toBe(
      `<h2><span>${TEXT}</span></h2>`,
    );
    expect(
      renderToString(
        <SplitHeadline as="h1" id="title">
          {TEXT}
        </SplitHeadline>,
      ),
    ).toBe(`<h1 id="title"><span>${TEXT}</span></h1>`);
  });

  test('splits a heading below the fold into hidden words, keeping one accessible name', async () => {
    const { screen, heading } = await renderBelowTheFold(<SplitHeadline>{TEXT}</SplitHeadline>);

    expect(isSplit(heading)).toBe(true);
    const words = heading.querySelectorAll('[aria-hidden="true"] > span');
    expect(words).toHaveLength(TEXT.split(' ').length);
    const firstWord = words[0] as HTMLElement;
    expect(getComputedStyle(firstWord).opacity).toBe('0');
    // The visually hidden copy gives the heading its name; the split pieces
    // are left out of it.
    await expect
      .element(screen.getByRole('heading', { name: TEXT, exact: true }))
      .toBeInTheDocument();
    // Strict Mode mounts twice; only one split and one hidden copy may remain.
    expect(heading.children).toHaveLength(2);
    expect(firstWord.querySelector('span')).toBeNull();
    expect(ScrollTrigger.getAll()).toHaveLength(1);
  });

  test('restores the original markup once it has animated in', async () => {
    const { heading } = await renderBelowTheFold(
      <SplitHeadline duration={0.2} stagger={0.02}>
        {TEXT}
      </SplitHeadline>,
    );

    heading.scrollIntoView({ block: 'center' });

    await expect.poll(() => heading.innerHTML, UNTIL_ANIMATED).toBe(`<span>${TEXT}</span>`);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('splits by line', async () => {
    const { heading } = await renderBelowTheFold(
      <SplitHeadline by="lines" style={{ width: '8em' }}>
        {TEXT}
      </SplitHeadline>,
    );

    const lines = (heading.firstElementChild as HTMLElement).children;
    expect(lines.length).toBeGreaterThan(1);
    expect(Array.from(lines, (line) => line.textContent.trim()).join(' ')).toBe(TEXT);
  });

  test('wraps each piece in a clipping mask when mask is set', async () => {
    const { heading } = await renderBelowTheFold(
      <SplitHeadline by="lines" mask>
        {TEXT}
      </SplitHeadline>,
    );

    const line = heading.querySelector('span > span') as HTMLElement;
    const piece = line.firstElementChild as HTMLElement;
    expect(getComputedStyle(line).overflow).toBe('clip');
    expect(getComputedStyle(piece).opacity).toBe('1');
    expect(getComputedStyle(piece).transform).not.toBe('none');
  });

  test('leaves a heading that is already on screen alone', async () => {
    const screen = await render(<SplitHeadline>{TEXT}</SplitHeadline>);
    const heading = screen.getByRole('heading').element() as HTMLElement;

    expectRestored(heading);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('with reduced motion, never splits the heading', async () => {
    await emulateReducedMotion(true);
    const { heading } = await renderBelowTheFold(<SplitHeadline>{TEXT}</SplitHeadline>);

    expectRestored(heading);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('restores the heading as soon as reduced motion is turned on', async () => {
    const { heading } = await renderBelowTheFold(<SplitHeadline>{TEXT}</SplitHeadline>);
    expect(isSplit(heading)).toBe(true);

    await emulateReducedMotion(true);

    await expect.poll(() => heading.innerHTML).toBe(`<span>${TEXT}</span>`);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('shows new text when its text changes after splitting', async () => {
    const { screen, heading } = await renderBelowTheFold(<SplitHeadline>{TEXT}</SplitHeadline>);
    expect(isSplit(heading)).toBe(true);

    await screen.rerender(
      <BelowTheFold>
        <SplitHeadline>Pricing that scales down</SplitHeadline>
      </BelowTheFold>,
    );

    await expect
      .element(screen.getByRole('heading', { name: 'Pricing that scales down', exact: true }))
      .toBeInTheDocument();
    expect(heading.textContent).not.toContain(TEXT);
  });

  test('restores the heading and kills its ScrollTrigger on unmount', async () => {
    const { screen, heading } = await renderBelowTheFold(<SplitHeadline>{TEXT}</SplitHeadline>);
    expect(isSplit(heading)).toBe(true);

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expectRestored(heading);
  });
});
