import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion } from '../../test/browser';
import { SAMPLE_IMAGE, SAMPLE_IMAGE_ALT } from '../../test/sample-media';
import { ParallaxMedia, type ParallaxMediaProps } from './ParallaxMedia';

function Media(props: Partial<ParallaxMediaProps>) {
  return (
    <ParallaxMedia data-testid="frame" aspectRatio="16 / 9" style={{ width: 480 }} {...props}>
      <img src={SAMPLE_IMAGE} alt={SAMPLE_IMAGE_ALT} />
    </ParallaxMedia>
  );
}

async function renderMedia(ui: React.ReactNode = <Media />) {
  const screen = await render(ui);
  const frame = screen.getByTestId('frame').element() as HTMLElement;
  const layer = frame.querySelector<HTMLElement>('[data-am-parallax-layer]');
  if (!layer) throw new Error('No media layer');
  return { screen, frame, layer };
}

const shift = (layer: HTMLElement) => Number(gsap.getProperty(layer, 'yPercent'));

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('ParallaxMedia', () => {
  test('server-renders the media in a sized frame, with no transform', () => {
    const html = renderToString(<Media />);

    expect(html).toContain('aspect-ratio:16 / 9');
    expect(html).toContain('--am-parallax-strength:0.12');
    expect(html).toContain(`alt="${SAMPLE_IMAGE_ALT}"`);
    expect(html).not.toContain('transform');
  });

  test('the media layer covers the frame, overhanging each edge', async () => {
    // Still, so the layer sits where the layout puts it.
    await emulateReducedMotion(true);
    const { frame, layer } = await renderMedia();

    const outer = frame.getBoundingClientRect();
    const inner = layer.getBoundingClientRect();
    expect(outer.height).toBeCloseTo(270, 0);
    expect(inner.top).toBeCloseTo(outer.top - outer.height * 0.06, 0);
    expect(inner.bottom).toBeCloseTo(outer.bottom + outer.height * 0.06, 0);
  });

  test('drifts with the scroll position, never uncovering an edge', async () => {
    const { frame, layer } = await renderMedia(
      <BelowTheFold>
        <Media />
      </BelowTheFold>,
    );
    // Strict Mode mounts twice; only one trigger may remain.
    expect(ScrollTrigger.getAll()).toHaveLength(1);

    const positions: number[] = [];
    for (const block of ['end', 'center', 'start'] as const) {
      const previous = positions.at(-1) ?? shift(layer);
      frame.scrollIntoView({ block });
      // ScrollTrigger updates on the next frame after a scroll.
      await expect.poll(() => shift(layer)).not.toBe(previous);
      positions.push(shift(layer));

      const outer = frame.getBoundingClientRect();
      const inner = layer.getBoundingClientRect();
      expect(inner.top).toBeLessThanOrEqual(outer.top + 0.5);
      expect(inner.bottom).toBeGreaterThanOrEqual(outer.bottom - 0.5);
    }
    // Moves down as the page scrolls up past it.
    expect(positions[0]).toBeLessThan(positions[1] as number);
    expect(positions[1]).toBeLessThan(positions[2] as number);
  });

  test('never moves the frame itself', async () => {
    const { frame } = await renderMedia(
      <BelowTheFold>
        <Media />
      </BelowTheFold>,
    );
    const before = frame.getBoundingClientRect();
    const top = before.top + window.scrollY;

    frame.scrollIntoView({ block: 'center' });
    const after = frame.getBoundingClientRect();

    expect(after.top + window.scrollY).toBe(top);
    expect(after.height).toBe(before.height);
    expect(getComputedStyle(frame).transform).toBe('none');
  });

  test('with reduced motion, is a still, centered crop', async () => {
    await emulateReducedMotion(true);
    const { layer } = await renderMedia(
      <BelowTheFold>
        <Media />
      </BelowTheFold>,
    );

    expect(layer.style.transform).toBe('');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('stops as soon as reduced motion is turned on', async () => {
    const { layer } = await renderMedia(
      <BelowTheFold>
        <Media />
      </BelowTheFold>,
    );
    expect(layer.style.transform).not.toBe('');

    await emulateReducedMotion(true);

    await expect.poll(() => layer.style.transform).toBe('');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('does nothing with a strength of 0', async () => {
    const { layer } = await renderMedia(<Media strength={0} />);

    expect(layer.style.transform).toBe('');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('reverts its transform and kills its ScrollTrigger on unmount', async () => {
    const { screen, layer } = await renderMedia(
      <BelowTheFold>
        <Media />
      </BelowTheFold>,
    );

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(layer.style.transform).toBe('');
  });
});
