import { expect, waitFor } from 'storybook/test';

import preview from '../../.storybook/preview';
import { prefersReducedMotion, ScrollStage, scrollingDocs } from '../../.storybook/story-helpers';
import { CountUp } from './CountUp';

/** The digits on screen (the screen-reader copy is separate). */
function displayed(root: HTMLElement): string {
  return root.querySelector('[aria-hidden="true"] > :last-child')?.textContent ?? '';
}

async function expectFinal(root: HTMLElement, text: string) {
  await waitFor(() => expect(displayed(root)).toBe(text), { timeout: 3000 });
}

const meta = preview.meta({
  title: 'Components/CountUp',
  component: CountUp,
  args: {
    value: 1200,
    from: 0,
    suffix: '+',
    duration: 1.5,
    delay: 0,
    threshold: 0.85,
    initiallyVisible: 'show',
  },
  argTypes: {
    initiallyVisible: { control: 'inline-radio', options: ['show', 'animate'] },
    formatOptions: { control: 'object' },
  },
});

/** A row of sample statistics that count up when scrolled into view. */
export const OnScroll = meta.story({
  parameters: scrollingDocs,
  render: (args) => (
    <ScrollStage>
      <dl className="stat-row">
        <div className="stat">
          <dt>Teams onboarded</dt>
          <dd>
            <CountUp {...args} data-testid="count" />
          </dd>
        </div>
        <div className="stat">
          <dt>Median setup time</dt>
          <dd>
            <CountUp {...args} value={14} suffix=" min" />
          </dd>
        </div>
      </dl>
      <p className="sample-note">Sample figures for a fictional company.</p>
    </ScrollStage>
  ),
  play: async ({ canvas, step }) => {
    const count = canvas.getByTestId('count');

    await step('starts from zero below the fold, unless motion is reduced', async () => {
      await expect(displayed(count)).toBe(prefersReducedMotion() ? '1,200+' : '0+');
    });

    await step('counts to the final value after scrolling into view', async () => {
      count.scrollIntoView({ block: 'center' });
      await expectFinal(count, '1,200+');
    });
  },
});

/** Currency, compact notation, decimals and units, all through `Intl.NumberFormat`. */
export const Formatting = meta.story({
  args: { initiallyVisible: 'animate', duration: 1 },
  render: (args) => (
    <dl className="stat-row">
      <div className="stat">
        <dt>Saved per team, per year</dt>
        <dd>
          <CountUp
            {...args}
            value={48000}
            suffix=""
            formatOptions={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
            data-testid="currency"
          />
        </dd>
      </div>
      <div className="stat">
        <dt>Requests handled</dt>
        <dd>
          <CountUp
            {...args}
            value={2_400_000}
            suffix=""
            formatOptions={{ notation: 'compact' }}
            data-testid="compact"
          />
        </dd>
      </div>
      <div className="stat">
        <dt>Uptime</dt>
        <dd>
          <CountUp {...args} value={99.95} from={90} suffix="%" data-testid="decimals" />
        </dd>
      </div>
    </dl>
  ),
  play: async ({ canvas }) => {
    await expectFinal(canvas.getByTestId('currency'), '$48,000');
    await expectFinal(canvas.getByTestId('compact'), '2.4M');
    await expectFinal(canvas.getByTestId('decimals'), '99.95%');
  },
});
