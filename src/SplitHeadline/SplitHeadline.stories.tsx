import { expect, waitFor } from 'storybook/test';

import preview from '../../.storybook/preview';
import { prefersReducedMotion, ScrollStage, scrollingDocs } from '../../.storybook/story-helpers';
import { SplitHeadline } from './SplitHeadline';

const HEADLINE = 'Internal tools without the ticket queue';

const meta = preview.meta({
  title: 'Components/SplitHeadline',
  component: SplitHeadline,
  args: {
    children: HEADLINE,
    as: 'h2',
    by: 'words',
    mask: false,
    duration: 0.6,
    delay: 0,
    threshold: 0.85,
    initiallyVisible: 'show',
  },
  argTypes: {
    as: { control: 'select', options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] },
    by: { control: 'inline-radio', options: ['words', 'lines'] },
    initiallyVisible: { control: 'inline-radio', options: ['show', 'animate'] },
  },
});

/** Waits until the heading is back to plain text, as rendered on the server. */
async function expectRestored(heading: HTMLElement) {
  await waitFor(() => expect(heading.innerHTML).toBe(`<span>${HEADLINE}</span>`), {
    timeout: 4000,
  });
}

/**
 * Animates word by word as it scrolls into view. While it is split, screen
 * readers still get the whole heading as one phrase.
 */
export const ByWord = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <SplitHeadline {...args} className="display-heading" />
    </ScrollStage>
  ),
  play: async ({ canvas, step }) => {
    const heading = canvas.getByRole('heading', { name: HEADLINE });

    await step('is split below the fold, unless motion is reduced', async () => {
      const split = heading.querySelector('[aria-hidden="true"]') !== null;
      await expect(split).toBe(!prefersReducedMotion());
    });

    await step('keeps one accessible name for the whole heading', async () => {
      await expect(heading).toHaveAccessibleName(HEADLINE);
    });

    await step('returns to plain text after animating in', async () => {
      heading.scrollIntoView({ block: 'center' });
      await expectRestored(heading);
    });
  },
});

/** Each rendered line slides up from behind a mask. Line breaks follow the heading's width. */
export const ByLineWithMask = meta.story({
  args: { by: 'lines', mask: true },
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <SplitHeadline {...args} className="display-heading narrow" />
    </ScrollStage>
  ),
  play: async ({ canvas }) => {
    const heading = canvas.getByRole('heading', { name: HEADLINE });
    await expect(heading).toHaveAccessibleName(HEADLINE);
    heading.scrollIntoView({ block: 'center' });
    await expectRestored(heading);
  },
});

/** Animates straight away with `initiallyVisible="animate"`, for client-rendered views. */
export const OnLoad = meta.story({
  args: { as: 'h1', initiallyVisible: 'animate' },
  render: (args) => <SplitHeadline {...args} className="display-heading" />,
  play: async ({ canvas }) => {
    const heading = canvas.getByRole('heading', { level: 1, name: HEADLINE });
    await expectRestored(heading);
  },
});
