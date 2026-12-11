import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion, UNTIL_ANIMATED } from '../../test/browser';
import { DrawPath, type DrawPathProps } from './DrawPath';

const LINE = 'M10 50 C 60 0, 140 100, 190 50';

function Chart(props: Partial<DrawPathProps>) {
  return (
    <DrawPath data-testid="svg" viewBox="0 0 200 100" width="200" height="100" {...props}>
      <path d={LINE} fill="none" stroke="currentColor" strokeWidth="4" />
    </DrawPath>
  );
}

async function renderBelowTheFold(ui: React.ReactNode = <Chart />) {
  const screen = await render(<BelowTheFold>{ui}</BelowTheFold>);
  const svg = screen.getByTestId('svg').element() as SVGSVGElement;
  const path = svg.querySelector('path') as SVGPathElement;
  return { screen, svg, path };
}

/**
 * How much of the stroke is drawn, from 0 to 1. DrawSVG sets the visible
 * length as the first dash; with no dash pattern, the stroke is complete.
 */
function drawnFraction(path: SVGPathElement): number {
  const dashes = getComputedStyle(path).strokeDasharray;
  if (dashes === 'none') return 1;
  return Math.min(1, parseFloat(dashes) / path.getTotalLength());
}

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('DrawPath', () => {
  test('server-renders a decorative SVG, fully drawn', () => {
    const html = renderToString(<Chart />);

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
    expect(html).not.toContain('role=');
    expect(html).not.toContain('stroke-dash');
  });

  test('server-renders a meaningful SVG as an image with a title and description', () => {
    const html = renderToString(
      <Chart title="Requests per day" description="Requests double between March and June." />,
    );
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const svg = doc.querySelector('svg') as SVGSVGElement;
    const titleId = svg.getAttribute('aria-labelledby') ?? '';
    const descriptionId = svg.getAttribute('aria-describedby') ?? '';

    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
    expect(doc.getElementById(titleId)?.textContent).toBe('Requests per day');
    expect(doc.getElementById(descriptionId)?.textContent).toBe(
      'Requests double between March and June.',
    );
  });

  test('exposes its title and description as the image name and description', async () => {
    const screen = await render(
      <Chart title="Requests per day" description="Requests double between March and June." />,
    );

    const image = screen.getByRole('img', { name: 'Requests per day' });
    await expect
      .element(image)
      .toHaveAccessibleDescription('Requests double between March and June.');
  });

  test('hides the stroke below the fold, then draws it on scroll', async () => {
    const { path } = await renderBelowTheFold(<Chart duration={0.3} />);

    expect(drawnFraction(path)).toBeCloseTo(0, 2);
    // Strict Mode mounts twice; the first trigger must have been cleaned up.
    expect(ScrollTrigger.getAll()).toHaveLength(1);

    path.scrollIntoView({ block: 'center' });

    await expect.poll(() => path.style.strokeDasharray, UNTIL_ANIMATED).toBe('');
    expect(path.style.strokeDashoffset).toBe('');
  });

  test('ties drawing to the scroll position with scrub', async () => {
    const { svg, path } = await renderBelowTheFold(<Chart scrub />);
    expect(drawnFraction(path)).toBeCloseTo(0, 2);

    // Past the end of the scroll range: fully drawn.
    svg.scrollIntoView({ block: 'start' });
    await expect.poll(() => drawnFraction(path), UNTIL_ANIMATED).toBeCloseTo(1, 2);

    // Back above the start: undrawn again.
    window.scrollTo(0, 0);
    await expect.poll(() => drawnFraction(path), UNTIL_ANIMATED).toBeCloseTo(0, 2);
  });

  test('draws only the shapes matching selector', async () => {
    const { svg } = await renderBelowTheFold(
      <DrawPath data-testid="svg" viewBox="0 0 200 100" selector="[data-draw]">
        <rect width="200" height="100" fill="#e8eeea" />
        <path data-draw d={LINE} fill="none" stroke="currentColor" />
      </DrawPath>,
    );

    expect(drawnFraction(svg.querySelector('[data-draw]') as SVGPathElement)).toBeCloseTo(0, 2);
    expect((svg.querySelector('rect') as SVGRectElement).style.strokeDasharray).toBe('');
  });

  test('leaves an SVG that is already on screen alone', async () => {
    const screen = await render(<Chart />);
    const path = (screen.getByTestId('svg').element() as SVGSVGElement).querySelector('path');

    expect(path?.getAttribute('style')).toBeNull();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('with reduced motion, shows the SVG fully drawn', async () => {
    await emulateReducedMotion(true);
    const { path } = await renderBelowTheFold();

    expect(path.getAttribute('style')).toBeNull();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('draws the whole stroke as soon as reduced motion is turned on', async () => {
    const { path } = await renderBelowTheFold();
    expect(drawnFraction(path)).toBeCloseTo(0, 2);

    await emulateReducedMotion(true);

    await expect.poll(() => path.getAttribute('style') ?? '').toBe('');
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('reverts its styles and kills its ScrollTrigger on unmount', async () => {
    const { screen, path } = await renderBelowTheFold();
    expect(drawnFraction(path)).toBeCloseTo(0, 2);

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(path.getAttribute('style') ?? '').toBe('');
  });
});
