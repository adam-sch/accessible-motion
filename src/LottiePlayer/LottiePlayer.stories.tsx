import '../../test/lottie-wasm';

import { expect, waitFor } from 'storybook/test';

import preview from '../../.storybook/preview';
import { prefersReducedMotion } from '../../.storybook/story-helpers';
import { SAMPLE_ANIMATION } from '../../test/sample-animation';
import { LottiePlayer } from './LottiePlayer';

const meta = preview.meta({
  title: 'Components/LottiePlayer',
  component: LottiePlayer,
  args: {
    data: SAMPLE_ANIMATION,
    alt: 'An orange ball bouncing',
    aspectRatio: '1 / 1',
    autoplay: true,
    loop: true,
    speed: 1,
    staticFrame: 'last',
    controls: true,
  },
  argTypes: {
    data: { control: false },
    poster: { control: false },
  },
});

function rootOf(canvasElement: HTMLElement): HTMLElement {
  const root = canvasElement.querySelector<HTMLElement>('[data-am-lottie]');
  if (!root) throw new Error('No player');
  return root;
}

const UNTIL_LOADED = { timeout: 5000 };

/**
 * Plays while it is on screen and pauses off screen. The button pauses it
 * until it is pressed again (WCAG 2.2.2, Pause, Stop, Hide). With reduced
 * motion, it shows a still frame and plays only when asked.
 */
export const Default = meta.story({
  render: (args) => <LottiePlayer {...args} className="lottie" />,
  play: async ({ canvas, canvasElement, step, userEvent }) => {
    const root = rootOf(canvasElement);

    await step('has a text alternative', async () => {
      await expect(canvas.getByRole('img', { name: 'An orange ball bouncing' })).toBeVisible();
    });

    if (prefersReducedMotion()) {
      await step('with reduced motion, stays still until played', async () => {
        await userEvent.click(await canvas.findByRole('button', { name: 'Play animation' }));
        await waitFor(() => expect(root).toHaveAttribute('data-playing'), UNTIL_LOADED);
        await userEvent.click(canvas.getByRole('button', { name: 'Pause animation' }));
        await waitFor(() => expect(root).not.toHaveAttribute('data-playing'));
      });
      return;
    }

    await step('plays on its own', async () => {
      await waitFor(() => expect(root).toHaveAttribute('data-playing'), UNTIL_LOADED);
    });

    await step('the pause button stops it', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Pause animation' }));
      await waitFor(() => expect(root).not.toHaveAttribute('data-playing'));
      await expect(canvas.getByRole('button', { name: 'Play animation' })).toBeVisible();
    });

    await step('the play button starts it again', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Play animation' }));
      await waitFor(() => expect(root).toHaveAttribute('data-playing'));
      await expect(canvas.getByRole('button', { name: 'Pause animation' })).toBeVisible();
    });
  },
});

/** Waits on its last frame until someone presses Play, then plays once. */
export const PlayOnRequest = meta.story({
  args: { autoplay: false, loop: false },
  render: (args) => <LottiePlayer {...args} className="lottie" />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const root = rootOf(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Play animation' }));
    await waitFor(() => expect(root).toHaveAttribute('data-playing'), UNTIL_LOADED);
    // It plays once, then offers to play again.
    await waitFor(
      () => expect(canvas.getByRole('button', { name: 'Play animation' })).toBeVisible(),
      UNTIL_LOADED,
    );
  },
});

/** Purely decorative: an empty `alt` hides it from assistive technology. */
export const Decorative = meta.story({
  args: { alt: '' },
  render: (args) => <LottiePlayer {...args} className="lottie" />,
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('img')).toBeNull();
  },
});
