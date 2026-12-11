'use client';

import { type HTMLAttributes, type ReactElement, useRef } from 'react';

import { DEFAULT_THRESHOLD } from '../internal/motion';
import {
  type InitiallyVisible,
  type RevealDirection,
  useScrollReveal,
} from '../internal/use-scroll-reveal';

/** Container elements `Stagger` can render. Use a list for list content. */
export type StaggerElement = 'div' | 'section' | 'ul' | 'ol' | 'dl';

export interface StaggerProps extends HTMLAttributes<HTMLElement> {
  /** Element to render. Its direct children are animated in turn. Defaults to `'div'`. */
  as?: StaggerElement;
  /** Seconds between one child starting and the next. Defaults to `0.08`. */
  stagger?: number;
  /** Direction each child moves as it appears. Defaults to `'up'`. */
  direction?: RevealDirection;
  /** How far each child travels, in pixels. Defaults to `24`. */
  distance?: number;
  /** Length of each child's animation in seconds. Defaults to `0.5`. */
  duration?: number;
  /** Delay before the first child starts, in seconds. Defaults to `0`. */
  delay?: number;
  /**
   * How far down the viewport the container's top edge must reach before
   * the children animate, from `0` (top) to `1` (bottom). Defaults to `0.85`.
   */
  threshold?: number;
  /**
   * What to do when the container is already on screen at mount. Defaults
   * to `'show'`, which leaves server-rendered content alone.
   */
  initiallyVisible?: InitiallyVisible;
}

/**
 * Animates its direct children in, one after another, when the container
 * scrolls into view. Renders the container element itself, so
 * `<Stagger as="ul">` keeps list semantics intact.
 *
 * Renders its final state on the server and without JavaScript. With
 * `prefers-reduced-motion: reduce`, every child is shown in place
 * immediately.
 */
export function Stagger({
  as = 'div',
  stagger = 0.08,
  direction = 'up',
  distance = 24,
  duration = 0.5,
  delay = 0,
  threshold = DEFAULT_THRESHOLD,
  initiallyVisible = 'show',
  children,
  ...rest
}: StaggerProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, {
    targets: 'children',
    direction,
    distance,
    duration,
    delay,
    stagger,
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
