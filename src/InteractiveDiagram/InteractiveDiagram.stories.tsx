import { expect, waitFor } from 'storybook/test';

import preview from '../../.storybook/preview';
import { SAMPLE_REGIONS, SAMPLE_VIEWBOX, SampleConnectors } from '../../test/sample-diagram';
import { InteractiveDiagram } from './InteractiveDiagram';

const TITLE = 'How a form submission travels, sample architecture';

const meta = preview.meta({
  title: 'Components/InteractiveDiagram',
  component: InteractiveDiagram,
  args: {
    title: TITLE,
    viewBox: SAMPLE_VIEWBOX,
    regions: SAMPLE_REGIONS,
    dim: 0.7,
    children: <SampleConnectors />,
  },
  argTypes: {
    dim: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    regions: { control: false },
    children: { control: false },
  },
});

/**
 * Hover over, tab to, or press a box to highlight it and its details. Focus
 * and hover do the same thing; pressing keeps the highlight until it is
 * pressed again or Escape is pressed.
 */
export const Default = meta.story({
  render: (args) => <InteractiveDiagram {...args} className="diagram" />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const details = (label: string) =>
      Array.from(canvasElement.querySelectorAll('li')).find((li) =>
        li.textContent.startsWith(label),
      );

    await step('Tab reaches every region, and focus highlights its details', async () => {
      for (const region of SAMPLE_REGIONS) {
        await userEvent.tab();
        const button = canvas.getByRole('button', { name: region.label });
        await expect(button).toHaveFocus();
        await expect(button).toHaveAccessibleDescription(
          `${region.label} ${region.detail as string}`,
        );
        await waitFor(() => expect(details(region.label)).toHaveAttribute('data-active'));
      }
    });

    await step('Enter keeps a region highlighted after focus leaves', async () => {
      const database = canvas.getByRole('button', { name: 'Database' });
      await userEvent.keyboard('{Enter}');
      await expect(database).toHaveAttribute('aria-pressed', 'true');
      database.blur();
      await waitFor(() => expect(details('Database')).toHaveAttribute('data-active'));
    });

    await step('Escape releases it', async () => {
      const database = canvas.getByRole('button', { name: 'Database' });
      database.focus();
      await userEvent.keyboard('{Escape}');
      database.blur();
      await expect(database).toHaveAttribute('aria-pressed', 'false');
      await waitFor(() => expect(details('Database')).not.toHaveAttribute('data-active'));
    });
  },
});
