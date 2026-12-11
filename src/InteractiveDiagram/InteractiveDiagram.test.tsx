import gsap from 'gsap';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { emulateReducedMotion } from '../../test/browser';
import { SAMPLE_REGIONS, SAMPLE_VIEWBOX, SampleConnectors } from '../../test/sample-diagram';
import { InteractiveDiagram } from './InteractiveDiagram';

const TITLE = 'How a form submission travels, sample architecture';

function Diagram() {
  return (
    <InteractiveDiagram
      data-testid="diagram"
      title={TITLE}
      viewBox={SAMPLE_VIEWBOX}
      regions={SAMPLE_REGIONS}
      style={{ maxWidth: 400 }}
    >
      <SampleConnectors />
    </InteractiveDiagram>
  );
}

async function renderDiagram() {
  const screen = await render(
    <>
      {/* Somewhere for the pointer to rest, clear of the diagram. */}
      <div data-testid="pointer-rest" style={{ height: 40 }} />
      <Diagram />
    </>,
  );
  await userEvent.hover(screen.getByTestId('pointer-rest'));
  const root = screen.getByTestId('diagram').element() as HTMLElement;
  const region = (id: string) => root.querySelector(`[data-am-region="${id}"]`) as SVGGElement;
  const detail = (label: string) =>
    Array.from(root.querySelectorAll('li')).find((li) => li.textContent.startsWith(label));
  return { screen, root, region, detail };
}

/** Each region's opacity, once highlighting has settled. */
function opacities(root: HTMLElement) {
  return Array.from(root.querySelectorAll<SVGGElement>('[data-am-region]'), (g) =>
    Number(getComputedStyle(g).opacity).toFixed(2),
  );
}

/** Which regions and details are marked active. */
function activeState(root: HTMLElement) {
  return {
    regions: Array.from(root.querySelectorAll('[data-am-region][data-active]'), (el) =>
      el.getAttribute('data-am-region'),
    ),
    details: Array.from(root.querySelectorAll('li[data-active]'), (li) => li.id.split('-').at(-1)),
  };
}

afterEach(async () => {
  await emulateReducedMotion(false);
});

describe('InteractiveDiagram', () => {
  test('server-renders labelled images and a visible details list', () => {
    const html = renderToString(<Diagram />);
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const regions = Array.from(doc.querySelectorAll('[data-am-region]'));
    expect(regions.map((g) => [g.getAttribute('role'), g.getAttribute('aria-label')])).toEqual(
      SAMPLE_REGIONS.map((r) => ['img', r.label]),
    );
    expect(doc.querySelector('[tabindex]')).toBeNull();
    expect(doc.querySelector('figcaption')?.textContent).toBe(TITLE);
    expect(Array.from(doc.querySelectorAll('li'), (li) => li.textContent)).toEqual(
      SAMPLE_REGIONS.map((r) => `${r.label} ${r.detail as string}`),
    );
  });

  test('after hydration, each region is a button described by its details', async () => {
    const { screen } = await renderDiagram();

    for (const region of SAMPLE_REGIONS) {
      const button = screen.getByRole('button', { name: region.label });
      await expect.element(button).toHaveAttribute('aria-pressed', 'false');
      await expect
        .element(button)
        .toHaveAccessibleDescription(`${region.label} ${region.detail as string}`);
    }
    await expect.element(screen.getByRole('group', { name: TITLE })).toBeInTheDocument();
  });

  test('Tab visits every region in order', async () => {
    const { screen } = await renderDiagram();

    for (const region of SAMPLE_REGIONS) {
      await userEvent.tab();
      await expect.element(screen.getByRole('button', { name: region.label })).toHaveFocus();
    }
  });

  test('focusing a region does exactly what hovering it does', async () => {
    await emulateReducedMotion(true);
    const { root, region } = await renderDiagram();

    await userEvent.hover(region('app'));
    const hoverState = { opacity: opacities(root), active: activeState(root) };
    await userEvent.unhover(region('app'));

    region('app').focus();
    // React applies the focus update in a microtask.
    await expect.poll(() => activeState(root).regions).toEqual(['app']);
    const focusState = { opacity: opacities(root), active: activeState(root) };

    expect(hoverState.active).toEqual({ regions: ['app'], details: ['app'] });
    expect(focusState).toEqual(hoverState);
    expect(focusState.opacity).toEqual(['0.70', '0.70', '1.00', '0.70']);
  });

  test('fades the other regions in full motion', async () => {
    const { root, region } = await renderDiagram();

    region('edge').focus();

    expect(opacities(root)).toEqual(['1.00', '1.00', '1.00', '1.00']);
    await expect.poll(() => opacities(root)).toEqual(['0.70', '1.00', '0.70', '0.70']);
  });

  test('pressing a region keeps it highlighted; pressing again or Escape releases it', async () => {
    await emulateReducedMotion(true);
    const { screen, root, region } = await renderDiagram();
    const button = screen.getByRole('button', { name: 'Database' });

    await userEvent.click(button);
    await userEvent.hover(screen.getByTestId('pointer-rest'));
    region('database').blur();

    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    expect(activeState(root).regions).toEqual(['database']);

    // Hovering another region previews it, then the pressed one returns.
    await userEvent.hover(region('browser'));
    expect(activeState(root).regions).toEqual(['browser']);
    await userEvent.hover(screen.getByTestId('pointer-rest'));
    expect(activeState(root).regions).toEqual(['database']);

    region('database').focus();
    await userEvent.keyboard('{Escape}');
    region('database').blur();
    await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => activeState(root).regions).toEqual([]);
    expect(opacities(root)).toEqual(['1.00', '1.00', '1.00', '1.00']);
  });

  test('Enter and Space press a focused region', async () => {
    const { screen } = await renderDiagram();
    const button = screen.getByRole('button', { name: 'Browser' });

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    await expect.element(button).toHaveAttribute('aria-pressed', 'false');
  });

  test('kills its tweens on unmount', async () => {
    const { screen, region } = await renderDiagram();
    region('edge').focus();
    const regions = SAMPLE_REGIONS.map((r) => region(r.id));

    await screen.unmount();

    expect(regions.flatMap((g) => gsap.getTweensOf(g))).toHaveLength(0);
  });
});
