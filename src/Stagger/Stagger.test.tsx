import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { BelowTheFold, emulateReducedMotion, UNTIL_ANIMATED } from '../../test/browser';
import { Stagger } from './Stagger';

const items = ['Deploy previews', 'Audit log', 'Single sign-on'];

function List(props: Partial<React.ComponentProps<typeof Stagger>>) {
  return (
    <Stagger as="ul" data-testid="list" {...props}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </Stagger>
  );
}

async function renderBelowTheFold() {
  const screen = await render(
    <BelowTheFold>
      <List />
    </BelowTheFold>,
  );
  const list = screen.getByTestId('list').element() as HTMLElement;
  return { screen, list, children: Array.from(list.children) as HTMLElement[] };
}

const opacities = (elements: HTMLElement[]) => elements.map((el) => getComputedStyle(el).opacity);

afterEach(async () => {
  await emulateReducedMotion(false);
  window.scrollTo(0, 0);
});

describe('Stagger', () => {
  test('server-renders the final state and keeps list semantics', () => {
    expect(renderToString(<List />)).toBe(
      '<ul data-testid="list"><li>Deploy previews</li><li>Audit log</li><li>Single sign-on</li></ul>',
    );
  });

  test('renders an accessible list', async () => {
    const screen = await render(<List />);
    await expect.element(screen.getByRole('list')).toBeVisible();
    expect(screen.getByRole('listitem').all()).toHaveLength(3);
  });

  test('hides the children below the fold, then reveals them in order on scroll', async () => {
    const { list, children } = await renderBelowTheFold();

    expect(opacities(children)).toEqual(['0', '0', '0']);
    expect(getComputedStyle(list).opacity).toBe('1'); // only the children animate
    expect(ScrollTrigger.getAll()).toHaveLength(1);

    list.scrollIntoView({ block: 'center' });

    // Mid-animation, an earlier child is always at least as visible as a later one.
    await expect.poll(() => Number(opacities(children)[0]), UNTIL_ANIMATED).toBeGreaterThan(0);
    const [first, , last] = opacities(children).map(Number);
    expect(first).toBeGreaterThanOrEqual(last ?? 0);

    await expect
      .poll(() => children.map((el) => el.style.cssText), UNTIL_ANIMATED)
      .toEqual(['', '', '']);
    expect(opacities(children)).toEqual(['1', '1', '1']);
  });

  test('leaves children that are already on screen alone', async () => {
    const screen = await render(<List />);
    const list = screen.getByTestId('list').element() as HTMLElement;

    expect(Array.from(list.children, (el) => (el as HTMLElement).style.cssText)).toEqual([
      '',
      '',
      '',
    ]);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('with reduced motion, shows every child in place with no scroll trigger', async () => {
    await emulateReducedMotion(true);
    const { children } = await renderBelowTheFold();

    expect(opacities(children)).toEqual(['1', '1', '1']);
    expect(children.map((el) => el.style.cssText)).toEqual(['', '', '']);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('shows hidden children as soon as reduced motion is turned on', async () => {
    const { children } = await renderBelowTheFold();
    expect(opacities(children)).toEqual(['0', '0', '0']);

    await emulateReducedMotion(true);

    await expect.poll(() => opacities(children)).toEqual(['1', '1', '1']);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  test('reverts its styles and kills its ScrollTrigger on unmount', async () => {
    const { screen, children } = await renderBelowTheFold();
    expect(opacities(children)).toEqual(['0', '0', '0']);

    await screen.unmount();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(children.map((el) => el.style.cssText)).toEqual(['', '', '']);
  });
});
