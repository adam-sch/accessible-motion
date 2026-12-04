'use client';

import { type HTMLAttributes, type ReactElement, useRef } from 'react';

import { DEFAULT_THRESHOLD } from '../internal/motion';
import {
  type InitiallyVisible,
  type RevealDirection,
  useScrollReveal,
} from '../internal/use-scroll-reveal';

/** Block-level elements `Reveal` can render. Transforms don't apply to inline elements. */
export type RevealElement =
  'div' | 'section' | 'article' | 'aside' | 'header' | 'footer' | 'figure' | 'li' | 'p';

export interface RevealProps extends HTMLAttributes<HTMLElement> {
  /** Element to render. Defaults to `'div'`. */
  as?: RevealElement;
  /** Direction the content moves as it appears. Defaults to `'up'`. */
  direction?: RevealDirection;
  /** How far the content travels, in pixels. Defaults to `24`. */
  distance?: number;
  /** Animation length in seconds. Defaults to `0.6`. */
  duration?: number;
  /** Delay before the animation starts, in seconds. Defaults to `0`. */
  delay?: number;
  /**
   * How far down the viewport the element's top edge must reach before it
   * animates, from `0` (top) to `1` (bottom). Defaults to `0.85`.
   */
  threshold?: number;
  /**
   * What to do when the element is already on screen at mount. Defaults to
   * `'show'`, which leaves server-rendered content alone instead of hiding
   * it and fading it back in.
   */
  initiallyVisible?: InitiallyVisible;
}

/**
 * Fades and slides its content in when it scrolls into view.
 *
 * Renders its final state on the server and without JavaScript. With
 * `prefers-reduced-motion: reduce`, content is shown in place immediately:
 * no movement, no fade, no scroll trigger.
 */
export function Reveal({
  as = 'div',
  direction = 'up',
  distance = 24,
  duration = 0.6,
  delay = 0,
  threshold = DEFAULT_THRESHOLD,
  initiallyVisible = 'show',
  children,
  ...rest
}: RevealProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, {
    targets: 'self',
    direction,
    distance,
    duration,
    delay,
    stagger: 0,
    threshold,
    initiallyVisible,
  });

  // Every allowed tag is an HTMLElement that accepts these attributes; typing
  // it as a div keeps the ref type simple.
  const Tag = as as 'div';
  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}
