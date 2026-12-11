import { expect, waitFor } from 'storybook/test';

import preview from '../../.storybook/preview';
import { ScrollStage, scrollingDocs } from '../../.storybook/story-helpers';
import { DrawPath } from './DrawPath';

const meta = preview.meta({
  title: 'Components/DrawPath',
  component: DrawPath,
  args: {
    // Each story renders its own shapes.
    children: null,
    duration: 1.5,
    delay: 0,
    stagger: 0,
    scrub: false,
    threshold: 0.85,
    initiallyVisible: 'show',
  },
  argTypes: {
    initiallyVisible: { control: 'inline-radio', options: ['show', 'animate'] },
    children: { control: false },
  },
});

/** Waits until every stroke in the SVG is complete, with no dash pattern left. */
async function expectFullyDrawn(svg: SVGSVGElement) {
  await waitFor(
    async () => {
      for (const path of svg.querySelectorAll('path')) {
        await expect(getComputedStyle(path).strokeDasharray).toBe('none');
      }
    },
    { timeout: 4000 },
  );
}

/**
 * A decorative flourish. It has no title, so it is `aria-hidden` and screen
 * readers skip it.
 */
export const Decorative = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <DrawPath {...args} viewBox="0 0 400 80" width="400" className="flourish">
        <path d="M10 60 C 80 10, 140 10, 200 40 S 320 70, 390 20" />
      </DrawPath>
    </ScrollStage>
  ),
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg.flourish') as SVGSVGElement;
    await expect(svg).toHaveAttribute('aria-hidden', 'true');
    await expect(svg).not.toHaveAttribute('role');

    svg.scrollIntoView({ block: 'center' });
    await expectFullyDrawn(svg);
  },
});

/**
 * A chart line that carries information. Its title names the image and its
 * description gives the trend, so the drawing adds nothing a screen reader
 * user misses.
 */
export const Meaningful = meta.story({
  args: {
    title: 'Weekly deploys, sample data',
    description: 'Deploys rise from about 20 a week in January to about 60 a week in June.',
    initiallyVisible: 'animate',
    stagger: 0.3,
  },
  render: (args) => (
    <DrawPath {...args} viewBox="0 0 400 200" width="400" className="chart">
      <path className="chart-axis" d="M40 10 V170 H390" />
      <path className="chart-line" d="M40 150 L110 140 L180 120 L250 90 L320 60 L390 30" />
    </DrawPath>
  ),
  play: async ({ canvas, canvasElement }) => {
    const chart = canvas.getByRole('img', { name: 'Weekly deploys, sample data' });
    await expect(chart).toHaveAccessibleDescription(
      'Deploys rise from about 20 a week in January to about 60 a week in June.',
    );
    await expectFullyDrawn(canvasElement.querySelector('svg.chart') as SVGSVGElement);
  },
});

/**
 * Draws as you scroll and undraws as you scroll back, with `scrub`. The
 * drawing follows the scrollbar, so it never moves on its own.
 */
export const Scrubbed = meta.story({
  args: { scrub: true },
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <DrawPath {...args} viewBox="0 0 400 80" width="400" className="flourish">
        <path d="M10 40 H390" />
      </DrawPath>
    </ScrollStage>
  ),
});
