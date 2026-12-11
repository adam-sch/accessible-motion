import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterAll, afterEach, beforeEach, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { emulateReducedMotion } from '../../test/browser';
import { SAMPLE_STEPS, SAMPLE_STEPS_WITH_LINK } from '../../test/sample-steps';
import { PinnedSteps, type PinnedStepsProps } from './PinnedSteps';

function Steps(props: Partial<PinnedStepsProps>) {
  return (
    <>
      <div style={{ height: '120vh' }} />
      <PinnedSteps data-testid="steps" steps={SAMPLE_STEPS} fade={0} {...props} />
      <div style={{ height: '120vh' }} />
    </>
  );
}

async function renderSteps(ui: React.ReactNode = <Steps />) {
  const screen = await render(ui);
  const root = screen.getByTestId('steps').element() as HTMLElement;
  const texts = Array.from(root.querySelectorAll<HTMLElement>('[data-am-step-text]'));
  const media = Array.from(root.querySelectorAll<HTMLElement>('[data-am-step-media]'));
  return { screen, root, texts, media };
}

/** The item at `index`, which the test expects to exist. */
function at<T>(items: T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`No item at ${String(index)}`);
  return item;
}

const opacities = (media: HTMLElement[]) => media.map((m) => getComputedStyle(m).opacity);

/** Scrolls so the middle of a step's text is at the middle of the viewport. */
function scrollToStep(text: HTMLElement) {
  text.scrollIntoView({ block: 'center' });
}

beforeEach(async () => {
  // Wide enough for the two-column, sticky layout.
  await page.viewport(1200, 800);
});

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

afterAll(async () => {
  // Put the default viewport back so later test files keep their layout.
  await page.viewport(414, 896);
});

describe('PinnedSteps', () => {
  test('server-renders every step in reading order: heading, text, then media', () => {
    const html = renderToString(<PinnedSteps steps={SAMPLE_STEPS} />);
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const order = Array.from(
      doc.querySelectorAll('h3, [data-am-step-text] p, [data-am-step-media] figcaption'),
      (el) => el.textContent.slice(0, 20),
    );
    expect(order).toEqual([
      'Connect a data sourc',
      'Point Acme Cloud at ',
      'Data source settings',
      'Build a form',
      'Drag fields onto a f',
      'Form builder',
      'Share it with your t',
      'Publish the form to ',
      'Sharing settings',
    ]);
    expect(html).not.toContain('opacity');
  });

  test('on a wide screen, stacks every step’s media in one sticky panel', async () => {
    const { texts, media } = await renderSteps();

    const tops = media.map((m) => Math.round(m.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    for (const m of media) expect(getComputedStyle(m).position).toBe('sticky');
    // Text in the first column, media in the second.
    expect(at(media, 0).getBoundingClientRect().left).toBeGreaterThan(
      at(texts, 0).getBoundingClientRect().right,
    );
    expect(opacities(media)).toEqual(['1', '0', '0']);
    // Strict Mode mounts twice; only one set of triggers may remain.
    expect(ScrollTrigger.getAll()).toHaveLength(SAMPLE_STEPS.length);
  });

  test('shows the media of the step in the middle of the viewport', async () => {
    const { texts, media } = await renderSteps();

    scrollToStep(at(texts, 1));
    await expect.poll(() => opacities(media)).toEqual(['0', '1', '0']);

    scrollToStep(at(texts, 2));
    await expect.poll(() => opacities(media)).toEqual(['0', '0', '1']);

    scrollToStep(at(texts, 0));
    await expect.poll(() => opacities(media)).toEqual(['1', '0', '0']);
  });

  test('only the visible media takes clicks', async () => {
    const { media } = await renderSteps();

    expect(media.map((m) => getComputedStyle(m).pointerEvents)).toEqual(['auto', 'none', 'none']);
  });

  test('focus inside a step makes it the current step', async () => {
    const { screen, media } = await renderSteps(<Steps steps={SAMPLE_STEPS_WITH_LINK} />);
    expect(opacities(media)).toEqual(['1', '0', '0']);

    (screen.getByRole('link', { name: 'Read the sharing guide' }).element() as HTMLElement).focus({
      preventScroll: true,
    });

    expect(opacities(media)).toEqual(['0', '0', '1']);
  });

  test('on a narrow screen, puts each step’s media under its text, all visible', async () => {
    await page.viewport(414, 800);
    const { texts, media } = await renderSteps();

    media.forEach((m, i) => {
      expect(m.getBoundingClientRect().top).toBeGreaterThan(
        at(texts, i).getBoundingClientRect().bottom,
      );
      expect(getComputedStyle(m).position).toBe('static');
    });
    expect(opacities(media)).toEqual(['1', '1', '1']);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('with reduced motion, puts each step’s media under its text, all visible', async () => {
    await emulateReducedMotion(true);
    const { texts, media } = await renderSteps();

    media.forEach((m, i) => {
      expect(m.getBoundingClientRect().top).toBeGreaterThan(
        at(texts, i).getBoundingClientRect().bottom,
      );
    });
    expect(opacities(media)).toEqual(['1', '1', '1']);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('shows every step’s media as soon as reduced motion is turned on', async () => {
    const { media } = await renderSteps();
    expect(opacities(media)).toEqual(['1', '0', '0']);

    await emulateReducedMotion(true);

    await expect.poll(() => opacities(media)).toEqual(['1', '1', '1']);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('reverts its styles and kills its ScrollTriggers on unmount', async () => {
    const { screen, media } = await renderSteps();

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    for (const m of media) expect(m.style.opacity).toBe('');
  });
});
