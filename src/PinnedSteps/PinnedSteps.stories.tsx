import { expect } from 'storybook/test';

import preview from '../../.storybook/preview';
import { SAMPLE_STEPS, SAMPLE_STEPS_WITH_LINK } from '../../test/sample-steps';
import { PinnedSteps } from './PinnedSteps';

const meta = preview.meta({
  title: 'Components/PinnedSteps',
  component: PinnedSteps,
  args: { steps: SAMPLE_STEPS, headingLevel: 'h3', fade: 0.4 },
  argTypes: {
    headingLevel: { control: 'select', options: ['h2', 'h3', 'h4', 'h5', 'h6'] },
    steps: { control: false },
  },
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '600px' } } },
});

/**
 * On a wide screen, the steps scroll past a sticky panel that shows the
 * current step's media. The page scrolls normally the whole time. On a narrow
 * screen, with reduced motion, or without JavaScript, each step's media sits
 * under its text.
 */
export const Default = meta.story({
  render: (args) => (
    <div className="steps-stage">
      <PinnedSteps {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const headings = canvas.getAllByRole('heading', { level: 3 });
    await expect(headings.map((h) => h.textContent)).toEqual(SAMPLE_STEPS.map((s) => s.title));
  },
});

/**
 * Tabbing to a link in a step's media makes that step current, so the link
 * is visible when it has focus.
 */
export const KeyboardFocus = meta.story({
  args: { steps: SAMPLE_STEPS_WITH_LINK },
  render: (args) => (
    <div className="steps-stage">
      <PinnedSteps {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByRole('link', { name: 'Read the sharing guide' });
    await userEvent.tab();
    await expect(link).toHaveFocus();
    const media = link.closest('[data-am-step-media]') as HTMLElement;
    await expect(getComputedStyle(media).opacity).toBe('1');
  },
});
