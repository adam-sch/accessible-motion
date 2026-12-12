import '../../test/lottie-wasm';

import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion } from '../../test/browser';
import { BALL, SAMPLE_ANIMATION } from '../../test/sample-animation';
import { SAMPLE_IMAGE } from '../../test/sample-media';
import { LottiePlayer, type LottiePlayerProps } from './LottiePlayer';

const ALT = 'An orange ball bouncing';
const SIZE = 200;

function Player(props: Partial<LottiePlayerProps>) {
  return (
    <LottiePlayer
      data-testid="player"
      data={SAMPLE_ANIMATION}
      alt={ALT}
      style={{ width: SIZE }}
      {...props}
    />
  );
}

/** Waits long enough for the player to load and render. */
const UNTIL_LOADED = { timeout: 5000, interval: 50 };

async function renderPlayer(ui: React.ReactNode = <Player />) {
  const screen = await render(ui);
  const root = screen.getByTestId('player').element() as HTMLElement;
  // The canvas appears once the player has loaded.
  const canvas = () => root.querySelector('canvas');
  return { screen, root, canvas };
}

const isPlaying = (root: HTMLElement) => root.hasAttribute('data-playing');

const button = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('button');

/** Whether the ball is drawn at a point given in animation coordinates. */
function ballAt(canvas: HTMLCanvasElement | null, [x, y]: readonly number[]): boolean {
  if (!canvas) return false;
  const context = canvas.getContext('2d');
  if (!context || canvas.width === 0) return false;
  const scale = canvas.width / BALL.size;
  const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(
    Math.round((x ?? 0) * scale),
    Math.round((y ?? 0) * scale),
    1,
    1,
  ).data;
  return a > 200 && r > 200 && g > 80 && g < 150 && b < 60;
}

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('LottiePlayer', () => {
  test('server-renders a sized frame with its text alternative and poster, and no button', () => {
    const html = renderToString(
      <Player poster={<img src={SAMPLE_IMAGE} alt="" />} aspectRatio="4 / 3" />,
    );

    expect(html).toContain('aspect-ratio:4 / 3');
    expect(html).toMatch(new RegExp(`role="img" aria-label="${ALT}"`));
    expect(html).toContain('data-am-lottie-poster=""');
    expect(html).not.toContain('<button');
  });

  test('hides a decorative animation (empty alt) from assistive technology', async () => {
    const { root } = await renderPlayer(<Player alt="" />);
    const media = root.querySelector('[data-am-lottie-media]');

    expect(media?.getAttribute('aria-hidden')).toBe('true');
    expect(media?.hasAttribute('role')).toBe(false);
  });

  test('plays once it is on screen, with a button to pause it', async () => {
    const { root } = await renderPlayer();

    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(true);
    expect(button(root)?.textContent).toBe('Pause animation');
  });

  test('hides the poster once the animation has loaded', async () => {
    const { root } = await renderPlayer(<Player poster={<img src={SAMPLE_IMAGE} alt="" />} />);
    const poster = root.querySelector<HTMLElement>('[data-am-lottie-poster]');

    expect(poster).not.toBeNull();
    await expect.poll(() => poster?.hidden, UNTIL_LOADED).toBe(true);
  });

  test('waits below the fold, plays on screen, and pauses off screen again', async () => {
    const { root } = await renderPlayer(
      <BelowTheFold>
        <Player />
      </BelowTheFold>,
    );
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(isPlaying(root)).toBe(false);

    root.scrollIntoView({ block: 'center' });
    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(true);

    window.scrollTo(0, 0);
    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(false);
    expect(button(root)?.textContent).toBe('Pause animation');
  });

  test('the button pauses it, and it stays paused off screen and back', async () => {
    const { root } = await renderPlayer(
      <BelowTheFold>
        <Player />
      </BelowTheFold>,
    );
    root.scrollIntoView({ block: 'center' });
    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(true);

    button(root)?.click();
    await expect.poll(() => isPlaying(root)).toBe(false);
    expect(button(root)?.textContent).toBe('Play animation');

    window.scrollTo(0, 0);
    root.scrollIntoView({ block: 'center' });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(isPlaying(root)).toBe(false);

    button(root)?.click();
    await expect.poll(() => isPlaying(root)).toBe(true);
    expect(button(root)?.textContent).toBe('Pause animation');
  });

  test('with reduced motion, shows the static frame and plays only on request', async () => {
    await emulateReducedMotion(true);
    const { root, canvas } = await renderPlayer(<Player staticFrame={30} />);

    await expect.poll(() => ballAt(canvas(), BALL.top), UNTIL_LOADED).toBe(true);
    expect(ballAt(canvas(), BALL.bottom)).toBe(false);
    expect(isPlaying(root)).toBe(false);
    expect(button(root)?.textContent).toBe('Play animation');

    button(root)?.click();
    await expect.poll(() => isPlaying(root)).toBe(true);
  });

  test('stops on the static frame as soon as reduced motion is turned on', async () => {
    const { root, canvas } = await renderPlayer(<Player staticFrame="first" />);
    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(true);

    await emulateReducedMotion(true);

    await expect.poll(() => isPlaying(root)).toBe(false);
    await expect.poll(() => ballAt(canvas(), BALL.bottom)).toBe(true);
    expect(ballAt(canvas(), BALL.top)).toBe(false);
  });

  test('with autoplay off, shows the static frame until the button plays it', async () => {
    const { root, canvas } = await renderPlayer(<Player autoplay={false} staticFrame={30} />);

    await expect.poll(() => ballAt(canvas(), BALL.top), UNTIL_LOADED).toBe(true);
    expect(isPlaying(root)).toBe(false);

    button(root)?.click();
    await expect.poll(() => isPlaying(root)).toBe(true);
  });

  test('when it does not loop, offers to play it again once it ends', async () => {
    const { root } = await renderPlayer(<Player loop={false} speed={4} />);
    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(true);

    await expect.poll(() => button(root)?.textContent, UNTIL_LOADED).toBe('Play animation');
    expect(isPlaying(root)).toBe(false);

    button(root)?.click();
    await expect.poll(() => isPlaying(root)).toBe(true);
  });

  test('renders no button when controls is false', async () => {
    const { root } = await renderPlayer(<Player controls={false} />);

    await expect.poll(() => isPlaying(root), UNTIL_LOADED).toBe(true);
    expect(button(root)).toBeNull();
  });
});
