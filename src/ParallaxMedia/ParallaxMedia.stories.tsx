import { expect } from 'storybook/test';

import preview from '../../.storybook/preview';
import { prefersReducedMotion, ScrollStage, scrollingDocs } from '../../.storybook/story-helpers';
import { SAMPLE_IMAGE, SAMPLE_IMAGE_ALT } from '../../test/sample-media';
import { ParallaxMedia } from './ParallaxMedia';

const meta = preview.meta({
  title: 'Components/ParallaxMedia',
  component: ParallaxMedia,
  args: {
    aspectRatio: '16 / 9',
    strength: 0.12,
    children: <img src={SAMPLE_IMAGE} alt={SAMPLE_IMAGE_ALT} />,
  },
  argTypes: {
    strength: { control: { type: 'range', min: 0, max: 0.5, step: 0.02 } },
    children: { control: false },
  },
});

/**
 * The image drifts a little as the page scrolls past it, and stays still when
 * the page does. With reduced motion it is a still, centered crop.
 */
export const OnScroll = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <ParallaxMedia {...args} className="parallax" data-testid="parallax" />
    </ScrollStage>
  ),
  play: async ({ canvas }) => {
    const frame = canvas.getByTestId('parallax');
    const layer = frame.querySelector('[data-am-parallax-layer]') as HTMLElement;

    await expect(canvas.getByRole('img', { name: SAMPLE_IMAGE_ALT })).toBeVisible();
    // The frame itself never moves; only the layer inside it does.
    await expect(getComputedStyle(frame).transform).toBe('none');
    await expect(layer.style.transform === '').toBe(prefersReducedMotion());
  },
});

/** A stronger drift, for a full-width band. */
export const Strong = meta.story({
  args: { strength: 0.3, aspectRatio: '21 / 9' },
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <ParallaxMedia {...args} className="parallax parallax--wide" />
    </ScrollStage>
  ),
});
