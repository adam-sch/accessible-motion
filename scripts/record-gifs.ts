// Records the README's animated previews from the built demo page:
// a short GIF of each component, and a still PNG of its final state for
// readers who prefer reduced motion.
//
//   pnpm build:demo && pnpm gifs
//
// Frames are screenshots taken in real time, so each frame's delay is the
// time that actually passed. The GIFs play three times, then stop on their
// final frame.
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import gifenc from 'gifenc';
import { chromium, type Locator, type Page } from 'playwright';
import { PNG } from 'pngjs';

const { applyPalette, GIFEncoder, quantize } = gifenc;

const PORT = 4797;
const URL = `http://localhost:${String(PORT)}/`;
const OUT = path.resolve(import.meta.dirname, '../docs/media');
const WIDTH = 1200;
const HEIGHT = 760;
const SCALE = 0.6;

interface Frame {
  png: Buffer;
  at: number;
}

/** Takes screenshots of `area` (or the viewport) until `run` finishes, then for `tail` ms more. */
async function record(page: Page, area: Locator | null, run: () => Promise<void>, tail = 400) {
  const frames: Frame[] = [];
  let done = false;
  const capture = async () => {
    let stopAt = Infinity;
    while (performance.now() < stopAt) {
      const clip = area ? await area.boundingBox() : null;
      const png = await page.screenshot(
        clip
          ? {
              clip: {
                x: Math.max(0, clip.x),
                y: Math.max(0, clip.y),
                width: Math.min(WIDTH, clip.width),
                height: Math.min(HEIGHT - Math.max(0, clip.y), clip.height),
              },
            }
          : {},
      );
      frames.push({ png, at: performance.now() });
      if (done && stopAt === Infinity) stopAt = performance.now() + tail;
    }
  };
  const capturing = capture();
  await run();
  done = true;
  await capturing;
  return frames;
}

/** Colors per GIF, plus one more for "unchanged since the last frame". */
const COLORS = 127;
const UNCHANGED = COLORS;
/** Frames closer together than this are dropped, which caps the frame rate. */
const MIN_FRAME_MS = 70;

async function save(name: string, recorded: Frame[]) {
  const kept: Frame[] = [];
  for (const frame of recorded) {
    const previous = kept.at(-1);
    if (!previous || frame.at - previous.at >= MIN_FRAME_MS) kept.push(frame);
  }
  const images = kept.map((frame) => PNG.sync.read(frame.png));
  const first = images[0];
  const last = images.at(-1);
  if (!first || !last) throw new Error(`No frames for ${name}`);
  const { width, height } = first;

  // One palette for the whole GIF, from its first, middle and last frames.
  const middle = images[Math.floor(images.length / 2)] ?? first;
  const colors = quantize(Buffer.concat([first.data, middle.data, last.data]), COLORS);
  const palette = [...colors, [255, 0, 255]];

  const gif = GIFEncoder();
  let previous: Uint8Array | undefined;
  for (const [i, image] of images.entries()) {
    // Clips can differ by a pixel; keep every frame the size of the first.
    if (image.width !== width || image.height !== height) continue;
    const index = applyPalette(image.data, colors);
    // Pixels that didn't change are transparent, so the previous frame shows through.
    const before = previous;
    const frame = before
      ? index.map((value, j) => (value === before[j] ? UNCHANGED : value))
      : index;
    previous = index;
    const next = kept[i + 1];
    gif.writeFrame(frame, width, height, {
      palette,
      delay: next ? Math.round(next.at - (kept[i]?.at ?? 0)) : 1500,
      repeat: 2,
      transparent: i > 0,
      transparentIndex: UNCHANGED,
      dispose: 1,
    });
  }
  gif.finish();
  const bytes = gif.bytes();
  await writeFile(path.join(OUT, `${name}.gif`), bytes);
  await writeFile(path.join(OUT, `${name}.png`), kept.at(-1)?.png ?? '');
  console.log(
    `${name}: ${String(kept.length)} frames, ${String(Math.round(bytes.length / 1000))} kB`,
  );
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** Scrolls so `locator`'s top sits `offset` pixels below the top of the viewport, instantly. */
async function scrollTo(locator: Locator, offset = 40) {
  await locator.evaluate((el, top) => {
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - top,
      behavior: 'instant',
    });
  }, offset);
}

/** Scrolls the page by `distance` pixels over `duration` ms, in small steps. */
async function scrollSmoothly(page: Page, distance: number, duration: number) {
  const steps = Math.round(duration / 40);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, distance / steps);
    await wait(40);
  }
}

const server = spawn(
  'pnpm',
  ['exec', 'vite', 'preview', 'demo', '--outDir', 'out', '--port', String(PORT), '--strictPort'],
  {
    stdio: 'ignore',
  },
);
try {
  for (let i = 0; ; i++) {
    try {
      await fetch(URL);
      break;
    } catch {
      if (i > 50) throw new Error('The demo server did not start. Run `pnpm build:demo` first.');
      await wait(200);
    }
  }

  const browser = await chromium.launch();
  const open = async () => {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      // Renders at a smaller size, which keeps the GIFs light.
      deviceScaleFactor: SCALE,
      reducedMotion: 'no-preference',
    });
    await page.goto(URL);
    await page.waitForLoadState('networkidle');
    await page.mouse.move(WIDTH - 5, 5);
    return page;
  };

  {
    const page = await open();
    const section = page.locator('.features');
    // Scrolling the section into view starts its animation; recording starts right after.
    await scrollTo(section, 0);
    await save('split-headline-and-stagger', await record(page, section, () => wait(1800)));
  }
  {
    const page = await open();
    const logos = page.locator('.customers');
    await scrollTo(logos, 120);
    await wait(300);
    await save('logo-marquee', await record(page, logos, () => wait(3500), 0));
  }
  {
    const page = await open();
    await scrollTo(page.locator('.features'), 200);
    await wait(1500);
    await save('parallax-media', await record(page, null, () => scrollSmoothly(page, 900, 2500)));
  }
  {
    const page = await open();
    await scrollTo(page.locator('.how'), 0);
    await wait(800);
    await save('pinned-steps', await record(page, null, () => scrollSmoothly(page, 1500, 3500)));
  }
  {
    const page = await open();
    const stats = page.locator('.stats');
    await scrollTo(stats, 0);
    await save('count-up-and-draw-path', await record(page, stats, () => wait(2500)));
  }
  {
    const page = await open();
    const diagram = page.locator('.architecture');
    await scrollTo(diagram, 0);
    await wait(1500);
    const regions = page.locator('[data-am-region]');
    await save(
      'interactive-diagram',
      await record(page, diagram, async () => {
        for (let i = 0; i < (await regions.count()); i++) {
          await regions.nth(i).hover();
          await wait(700);
        }
        await page.mouse.move(WIDTH - 5, 5);
        await wait(500);
      }),
    );
  }
  {
    const page = await open();
    const player = page.locator('.status');
    await scrollTo(player, 60);
    await page.locator('[data-am-lottie][data-playing]').waitFor();
    await save('lottie-player', await record(page, player, () => wait(3000), 0));
  }

  await browser.close();
} finally {
  server.kill();
}
