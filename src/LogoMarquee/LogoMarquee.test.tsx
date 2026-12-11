import gsap from 'gsap';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion } from '../../test/browser';
import { SAMPLE_COMPANIES, SampleLogo } from '../../test/sample-logos';
import { LogoMarquee } from './LogoMarquee';

const logos = SAMPLE_COMPANIES.map((name) => <SampleLogo key={name} name={name} />);

async function renderMarquee(ui: React.ReactNode = <Marquee />) {
  // A strip under the pointer pauses, so park the pointer in the top-left
  // corner, clear of the strip, wherever an earlier test left it.
  const screen = await render(
    <div style={{ paddingTop: 80 }}>
      <div
        data-testid="pointer-rest"
        style={{ position: 'fixed', inset: '0 auto auto 0', width: 8, height: 8 }}
      />
      {ui}
    </div>,
  );
  await userEvent.hover(screen.getByTestId('pointer-rest'));
  const root = screen.getByTestId('marquee').element() as HTMLElement;
  const track = root.querySelector<HTMLElement>('[data-am-marquee-track]');
  if (!track) throw new Error('No track');
  return { screen, root, track };
}

function Marquee(props: Partial<React.ComponentProps<typeof LogoMarquee>>) {
  return (
    <LogoMarquee label="Customers" data-testid="marquee" speed={200} {...props}>
      {props.children ?? logos}
    </LogoMarquee>
  );
}

const offset = (track: HTMLElement) => Number(gsap.getProperty(track, 'x'));

/** Resolves with whether the track moved over `ms` milliseconds. */
async function moves(track: HTMLElement, ms = 150): Promise<boolean> {
  const before = offset(track);
  await new Promise((resolve) => setTimeout(resolve, ms));
  return offset(track) !== before;
}

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('LogoMarquee', () => {
  test('server-renders one labelled list of logos, with no copies or button', () => {
    const html = renderToString(<Marquee />);
    const doc = new DOMParser().parseFromString(html, 'text/html');

    expect(doc.querySelectorAll('ul')).toHaveLength(1);
    expect(doc.querySelector('ul')?.getAttribute('aria-label')).toBe('Customers');
    expect(doc.querySelectorAll('li')).toHaveLength(SAMPLE_COMPANIES.length);
    expect(doc.querySelector('button')).toBeNull();
    expect(doc.querySelector('[style*="transform"]')).toBeNull();
  });

  test('moves, with copies that are hidden from screen readers and keyboard', async () => {
    const { screen, root, track } = await renderMarquee();

    await expect.poll(() => moves(track)).toBe(true);

    const lists = root.querySelectorAll('ul');
    expect(lists.length).toBeGreaterThan(1);
    for (const copy of Array.from(lists).slice(1)) {
      expect(copy.getAttribute('aria-hidden')).toBe('true');
      expect(copy.inert).toBe(true);
    }
    // Only the original list is in the accessibility tree.
    expect(screen.getByRole('list').all()).toHaveLength(1);
    expect(screen.getByRole('listitem').all()).toHaveLength(SAMPLE_COMPANIES.length);
    // Strict Mode mounts twice; only one tween may remain.
    expect(gsap.getTweensOf(track)).toHaveLength(1);
  });

  test('fills the strip with enough copies to loop without a gap', async () => {
    const { root } = await renderMarquee(<Marquee style={{ width: 1200 }} />);
    const list = root.querySelector('ul') as HTMLElement;

    await expect.poll(() => root.querySelectorAll('ul').length).toBeGreaterThan(1);
    const copies = root.querySelectorAll('ul').length - 1;
    expect(copies * list.offsetWidth).toBeGreaterThanOrEqual(1200);
  });

  test('the button pauses it, and it stays paused until played again', async () => {
    const { screen, track } = await renderMarquee();
    await expect.poll(() => moves(track)).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'Pause logos' }));
    await userEvent.unhover(screen.getByRole('button'));

    await expect.element(screen.getByRole('button', { name: 'Play logos' })).toBeVisible();
    expect(await moves(track)).toBe(false);

    await userEvent.click(screen.getByRole('button', { name: 'Play logos' }));

    await expect.element(screen.getByRole('button', { name: 'Pause logos' })).toBeVisible();
    expect(await moves(track)).toBe(true);
  });

  test('pauses while the pointer is over the logos', async () => {
    const { root, track } = await renderMarquee();
    await expect.poll(() => moves(track)).toBe(true);
    // The strip's frame, which stays still while the logos move inside it.
    const viewport = root.querySelector('[data-am-marquee-viewport]') as HTMLElement;

    await userEvent.hover(viewport);
    expect(await moves(track)).toBe(false);

    await userEvent.unhover(viewport);
    expect(await moves(track)).toBe(true);
  });

  test('pauses while a logo link has focus, and brings it into view', async () => {
    const { screen, root, track } = await renderMarquee(
      <Marquee style={{ width: 300 }}>
        {SAMPLE_COMPANIES.map((name) => (
          <a key={name} href={`#${name}`}>
            <SampleLogo name={name} />
          </a>
        ))}
      </Marquee>,
    );
    await expect.poll(() => moves(track)).toBe(true);

    const last = screen.getByRole('link', { name: 'Fictional Foods' }).element() as HTMLElement;
    last.focus();

    expect(await moves(track)).toBe(false);
    const viewport = root.querySelector('[data-am-marquee-viewport]') as HTMLElement;
    const box = last.getBoundingClientRect();
    expect(box.left).toBeGreaterThanOrEqual(viewport.getBoundingClientRect().left);
    expect(box.right).toBeLessThanOrEqual(viewport.getBoundingClientRect().right);

    last.blur();
    expect(await moves(track)).toBe(true);
  });

  test('does not run while it is off screen', async () => {
    const { track } = await renderMarquee(
      <BelowTheFold>
        <Marquee />
      </BelowTheFold>,
    );

    expect(await moves(track)).toBe(false);

    track.scrollIntoView({ block: 'center' });
    await expect.poll(() => moves(track)).toBe(true);
  });

  test('moves to the right when direction is "right"', async () => {
    const { track } = await renderMarquee(<Marquee direction="right" />);
    await expect.poll(() => moves(track)).toBe(true);

    const before = offset(track);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(offset(track)).toBeGreaterThan(before);
  });

  test('with reduced motion, is a static list that wraps, with no copies or button', async () => {
    await emulateReducedMotion(true);
    const { screen, root, track } = await renderMarquee();

    expect(root.querySelectorAll('ul')).toHaveLength(1);
    expect(screen.getByRole('button').query()).toBeNull();
    expect(getComputedStyle(root.querySelector('ul') as HTMLElement).flexWrap).toBe('wrap');
    expect(getComputedStyle(track).transform).toBe('none');
    expect(gsap.getTweensOf(track)).toHaveLength(0);
  });

  test('stops and becomes static as soon as reduced motion is turned on', async () => {
    const { screen, root, track } = await renderMarquee();
    await expect.poll(() => moves(track)).toBe(true);

    await emulateReducedMotion(true);

    await expect.poll(() => root.querySelectorAll('ul').length).toBe(1);
    expect(screen.getByRole('button').query()).toBeNull();
    expect(getComputedStyle(track).transform).toBe('none');
    expect(gsap.getTweensOf(track)).toHaveLength(0);
  });

  test('kills its tween on unmount', async () => {
    const { screen, track } = await renderMarquee();
    await expect.poll(() => moves(track)).toBe(true);

    await screen.unmount();

    expect(gsap.getTweensOf(track)).toHaveLength(0);
    expect(track.style.transform).toBe('');
  });
});
