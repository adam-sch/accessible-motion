import { expect } from 'storybook/test';

import preview from '../../.storybook/preview';
import {
  expectSettled,
  prefersReducedMotion,
  ScrollStage,
  scrollingDocs,
} from '../../.storybook/story-helpers';
import { Reveal } from './Reveal';

const meta = preview.meta({
  title: 'Components/Reveal',
  component: Reveal,
  args: {
    direction: 'up',
    distance: 24,
    duration: 0.6,
    delay: 0,
    threshold: 0.85,
    initiallyVisible: 'show',
  },
  argTypes: {
    direction: { control: 'inline-radio', options: ['up', 'down', 'left', 'right', 'none'] },
    initiallyVisible: { control: 'inline-radio', options: ['show', 'animate'] },
    as: { control: false },
  },
});

/** Fades and slides up as it scrolls into view. Scroll the canvas to see it. */
export const OnScroll = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <Reveal {...args} className="card" data-testid="reveal">
        <h3>Deploy previews</h3>
        <p>Every pull request gets its own URL, so reviewers can click through a change.</p>
      </Reveal>
    </ScrollStage>
  ),
  play: async ({ canvas, step }) => {
    const reveal = canvas.getByTestId('reveal');

    await step('starts hidden below the fold, unless motion is reduced', async () => {
      await expect(getComputedStyle(reveal).opacity).toBe(prefersReducedMotion() ? '1' : '0');
    });

    await step('ends fully visible after scrolling into view', async () => {
      reveal.scrollIntoView({ block: 'center' });
      await expectSettled(reveal);
    });
  },
});

/** Each direction, animated on load with `initiallyVisible="animate"`. */
export const Directions = meta.story({
  args: { initiallyVisible: 'animate' },
  render: (args) => (
    <div className="card-grid">
      {(['up', 'down', 'left', 'right', 'none'] as const).map((direction, index) => (
        <Reveal
          {...args}
          key={direction}
          direction={direction}
          delay={index * 0.1}
          className="card"
          data-testid="reveal"
        >
          <h3>{direction}</h3>
          <p>{direction === 'none' ? 'Fades in place.' : `Moves ${direction} as it fades in.`}</p>
        </Reveal>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const reveal of canvas.getAllByTestId('reveal')) await expectSettled(reveal);
  },
});

/**
 * A keyboard user can reach a link before it has scrolled far enough to
 * animate. Focus finishes the animation at once, so the focused link is
 * never invisible.
 */
export const KeyboardFocus = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <Reveal {...args} className="card" data-testid="reveal">
        <h3>Audit log</h3>
        <p>
          See who changed what and when. <a href="#audit-log-docs">Read the audit log guide</a>
        </p>
      </Reveal>
    </ScrollStage>
  ),
  play: async ({ canvas, userEvent }) => {
    const reveal = canvas.getByTestId('reveal');
    const link = canvas.getByRole('link', { name: 'Read the audit log guide' });

    await userEvent.tab();

    await expect(link).toHaveFocus();
    await expect(getComputedStyle(reveal).opacity).toBe('1');
  },
});

/** Renders any block element with your attributes, so landmarks and headings stay intact. */
export const AsSection = meta.story({
  args: { as: 'section', initiallyVisible: 'animate' },
  render: (args) => (
    <Reveal {...args} aria-labelledby="pricing-heading" className="card">
      <h3 id="pricing-heading">Pricing</h3>
      <p>Sample plans for a fictional company.</p>
    </Reveal>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole('region', { name: 'Pricing' });
    await expect(region.tagName).toBe('SECTION');
    await expectSettled(region);
  },
});
