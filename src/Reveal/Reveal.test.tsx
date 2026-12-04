import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion, UNTIL_ANIMATED } from '../../test/browser';
import { Reveal } from './Reveal';

async function renderBelowTheFold(ui: React.ReactNode) {
  const screen = await render(<BelowTheFold>{ui}</BelowTheFold>);
  const el = screen.getByTestId('reveal').element() as HTMLElement;
  return { screen, el };
}

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('Reveal', () => {
  test('server-renders the final state, with no inline styles', () => {
    expect(renderToString(<Reveal>Hello</Reveal>)).toBe('<div>Hello</div>');
    expect(
      renderToString(
        <Reveal as="section" className="intro" aria-label="Intro">
          Hello
        </Reveal>,
      ),
    ).toBe('<section class="intro" aria-label="Intro">Hello</section>');
  });

  test('hides content below the fold, then reveals it on scroll', async () => {
    const { el } = await renderBelowTheFold(<Reveal data-testid="reveal">Hello</Reveal>);

    expect(getComputedStyle(el).opacity).toBe('0');
    // Strict Mode mounts twice; the first trigger must have been cleaned up.
    expect(ScrollTrigger.getAll()).toHaveLength(1);

    el.scrollIntoView({ block: 'center' });

    await expect.poll(() => el.style.cssText, UNTIL_ANIMATED).toBe('');
    expect(getComputedStyle(el).opacity).toBe('1');
    expect(getComputedStyle(el).transform).toBe('none');
  });

  test('leaves content that is already on screen alone', async () => {
    const screen = await render(<Reveal data-testid="reveal">Hello</Reveal>);
    const el = screen.getByTestId('reveal').element() as HTMLElement;

    expect(el.style.cssText).toBe('');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('animates on-screen content when initiallyVisible is "animate"', async () => {
    const screen = await render(
      <Reveal data-testid="reveal" initiallyVisible="animate" duration={0.3}>
        Hello
      </Reveal>,
    );
    const el = screen.getByTestId('reveal').element() as HTMLElement;

    expect(Number(getComputedStyle(el).opacity)).toBeLessThan(1);
    await expect.poll(() => el.style.cssText, UNTIL_ANIMATED).toBe('');
  });

  test('with reduced motion, shows content in place with no scroll trigger', async () => {
    await emulateReducedMotion(true);
    const { el } = await renderBelowTheFold(<Reveal data-testid="reveal">Hello</Reveal>);

    expect(el.style.cssText).toBe('');
    expect(getComputedStyle(el).opacity).toBe('1');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('shows hidden content as soon as reduced motion is turned on', async () => {
    const { el } = await renderBelowTheFold(<Reveal data-testid="reveal">Hello</Reveal>);
    expect(getComputedStyle(el).opacity).toBe('0');

    await emulateReducedMotion(true);

    await expect.poll(() => getComputedStyle(el).opacity).toBe('1');
    expect(el.style.cssText).toBe('');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('shows its content the moment focus moves inside', async () => {
    const { screen, el } = await renderBelowTheFold(
      <Reveal data-testid="reveal">
        <a href="#details">Read the details</a>
      </Reveal>,
    );
    expect(getComputedStyle(el).opacity).toBe('0');

    // preventScroll isolates the focus handling from the scroll trigger.
    (screen.getByRole('link').element() as HTMLElement).focus({ preventScroll: true });

    expect(getComputedStyle(el).opacity).toBe('1');
    expect(el.style.cssText).toBe('');
  });

  test('reverts its styles and kills its ScrollTrigger on unmount', async () => {
    const { screen, el } = await renderBelowTheFold(<Reveal data-testid="reveal">Hello</Reveal>);
    expect(el.style.opacity).toBe('0');

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(el.style.cssText).toBe('');
  });
});
