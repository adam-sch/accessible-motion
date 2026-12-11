import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { clampThreshold, isInOrAboveViewport, registerScrollTrigger, triggerStart } from './motion';

describe('triggerStart', () => {
  test('converts a viewport fraction to a ScrollTrigger start value', () => {
    expect(triggerStart(0.85)).toBe('top 85%');
    expect(triggerStart(0.5)).toBe('top 50%');
  });

  test('clamps out-of-range thresholds', () => {
    expect(triggerStart(-1)).toBe('top 0%');
    expect(triggerStart(4)).toBe('top 100%');
    expect(clampThreshold(Number.NaN)).toBe(0.85);
  });
});

describe('isInOrAboveViewport', () => {
  const nodes: HTMLElement[] = [];

  function place(top: number): HTMLElement {
    const el = document.createElement('div');
    el.style.cssText = `position:absolute;left:0;top:${top}px;height:40px;width:40px`;
    document.body.append(el);
    nodes.push(el);
    return el;
  }

  afterEach(() => {
    for (const node of nodes.splice(0)) node.remove();
    window.scrollTo(0, 0);
  });

  test('is true for an element on screen', () => {
    expect(isInOrAboveViewport(place(10))).toBe(true);
  });

  test('is false for an element below the fold', () => {
    expect(isInOrAboveViewport(place(window.innerHeight + 200))).toBe(false);
  });

  test('is true for an element that has been scrolled past', () => {
    const el = place(window.innerHeight + 200);
    place(window.innerHeight * 4); // make the page tall enough to scroll
    window.scrollTo(0, window.innerHeight * 2);
    expect(isInOrAboveViewport(el)).toBe(true);
  });
});

describe('registerScrollTrigger', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('refreshes trigger positions once, after fonts load', async () => {
    const refresh = vi.spyOn(ScrollTrigger, 'refresh');

    registerScrollTrigger();
    registerScrollTrigger();
    await document.fonts.ready;
    await Promise.resolve();

    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
