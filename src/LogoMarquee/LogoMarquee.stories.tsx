import gsap from 'gsap';
import { expect, waitFor } from 'storybook/test';

import preview from '../../.storybook/preview';
import { prefersReducedMotion } from '../../.storybook/story-helpers';
import { SAMPLE_COMPANIES, SampleLogo } from '../../test/sample-logos';
import { LogoMarquee } from './LogoMarquee';

const meta = preview.meta({
  title: 'Components/LogoMarquee',
  component: LogoMarquee,
  args: {
    label: 'Teams using Acme Cloud',
    speed: 40,
    direction: 'left',
    gap: '3rem',
    children: SAMPLE_COMPANIES.map((name) => <SampleLogo key={name} name={name} />),
  },
  argTypes: {
    direction: { control: 'inline-radio', options: ['left', 'right'] },
    children: { control: false },
  },
});

function trackOf(canvasElement: HTMLElement): HTMLElement {
  const track = canvasElement.querySelector<HTMLElement>('[data-am-marquee-track]');
  if (!track) throw new Error('No marquee track');
  return track;
}

/** Whether the track moves over a short interval. */
async function isMoving(track: HTMLElement): Promise<boolean> {
  const before = gsap.getProperty(track, 'x');
  await new Promise((resolve) => setTimeout(resolve, 150));
  return gsap.getProperty(track, 'x') !== before;
}

/**
 * Scrolls continuously. Hovering over the logos or focusing one pauses it, and
 * the button pauses it until it is pressed again (WCAG 2.2.2, Pause, Stop,
 * Hide). With reduced motion, the logos are a static list.
 */
export const Default = meta.story({
  render: (args) => <LogoMarquee {...args} className="marquee" />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const track = trackOf(canvasElement);

    await step('only the original logos are in the accessibility tree', async () => {
      await expect(canvas.getAllByRole('list')).toHaveLength(1);
      await expect(canvas.getAllByRole('listitem')).toHaveLength(SAMPLE_COMPANIES.length);
    });

    if (prefersReducedMotion()) {
      await step('with reduced motion, is static and has no button', async () => {
        await expect(canvas.queryByRole('button')).toBeNull();
        await expect(await isMoving(track)).toBe(false);
      });
      return;
    }

    await step('the pause button stops the logos', async () => {
      await userEvent.click(await canvas.findByRole('button', { name: 'Pause logos' }));
      await expect(canvas.getByRole('button', { name: 'Play logos' })).toBeVisible();
      await expect(await isMoving(track)).toBe(false);
    });

    await step('the play button starts them again', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Play logos' }));
      await expect(canvas.getByRole('button', { name: 'Pause logos' })).toBeVisible();
      await waitFor(async () => {
        await expect(await isMoving(track)).toBe(true);
      });
    });
  },
});

/** Logos that are links. Focusing one pauses the strip and brings that logo into view. */
export const WithLinks = meta.story({
  args: {
    label: 'Case studies',
    children: SAMPLE_COMPANIES.map((name) => (
      <a key={name} href={`#case-study-${name.toLowerCase().replaceAll(' ', '-')}`}>
        <SampleLogo name={name} />
      </a>
    )),
  },
  render: (args) => <LogoMarquee {...args} className="marquee" />,
  play: async ({ canvas, canvasElement }) => {
    const last = canvas.getByRole('link', { name: SAMPLE_COMPANIES.at(-1) });
    last.focus();

    const viewport = canvasElement.querySelector('[data-am-marquee-viewport]') as HTMLElement;
    const box = last.getBoundingClientRect();
    await expect(box.left).toBeGreaterThanOrEqual(viewport.getBoundingClientRect().left);
    await expect(box.right).toBeLessThanOrEqual(viewport.getBoundingClientRect().right);
    await expect(await isMoving(trackOf(canvasElement))).toBe(false);
  },
});

/** Moves to the right, more slowly. */
export const RightAndSlow = meta.story({
  args: { direction: 'right', speed: 20 },
  render: (args) => <LogoMarquee {...args} className="marquee" />,
});
