'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { type CSSProperties, type HTMLAttributes, type ReactElement, useMemo, useRef } from 'react';

import {
  DEFAULT_THRESHOLD,
  isInOrAboveViewport,
  MOTION_CONDITIONS,
  type MotionConditions,
  registerScrollTrigger,
  triggerStart,
} from '../internal/motion';
import type { InitiallyVisible } from '../internal/use-scroll-reveal';
import { countDecimals, createFormatter } from './format';

export interface CountUpProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /**
   * The number to count to. This is what the server renders, what screen
   * readers announce, and what reduced motion shows.
   */
  value: number;
  /** The number to count from. Defaults to `0`. */
  from?: number;
  /** Digits after the decimal point. Defaults to the number of decimals in `value`. */
  decimals?: number;
  /**
   * Locale for number formatting. Defaults to `'en-US'`, so the server and
   * the browser produce the same text and hydration matches.
   */
  locale?: string;
  /** Extra `Intl.NumberFormat` options, such as `{ style: 'currency', currency: 'USD' }`. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Text before the number, such as `'$'`. */
  prefix?: string;
  /** Text after the number, such as `'+'` or `'%'`. */
  suffix?: string;
  /** Counting time in seconds. Defaults to `1.5`. */
  duration?: number;
  /** Delay before counting starts, in seconds. Defaults to `0`. */
  delay?: number;
  /**
   * How far down the viewport the number must reach before it counts, from
   * `0` (top) to `1` (bottom). Defaults to `0.85`.
   */
  threshold?: number;
  /**
   * What to do when the number is already on screen at mount. Defaults to
   * `'show'`, which keeps the server-rendered final value.
   */
  initiallyVisible?: InitiallyVisible;
}

/** Hidden visually, still read by screen readers. */
const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

/** Overlaps its children in one grid cell, so the cell is as wide as the widest one. */
const stack: CSSProperties = { display: 'inline-grid', fontVariantNumeric: 'tabular-nums' };
const sizer: CSSProperties = { gridArea: '1 / 1', visibility: 'hidden' };
// Start-aligned (the grid default), so the counter's top-left corner never
// moves as it grows. Browsers count a moved corner as a layout shift.
const counter: CSSProperties = { gridArea: '1 / 1' };

/**
 * Counts a statistic up from `from` to `value` when it scrolls into view.
 *
 * - The server renders the final value, so it is correct without
 *   JavaScript and for search engines.
 * - Screen readers only get the final value: the counting digits are
 *   `aria-hidden`, and a visually hidden copy of the final text is read
 *   instead.
 * - The number's box is sized for its widest text before counting starts,
 *   so surrounding content never moves.
 * - With `prefers-reduced-motion: reduce`, the final value is shown at once.
 */
export function CountUp({
  value,
  from = 0,
  decimals,
  locale = 'en-US',
  formatOptions,
  prefix = '',
  suffix = '',
  duration = 1.5,
  delay = 0,
  threshold = DEFAULT_THRESHOLD,
  initiallyVisible = 'show',
  ...rest
}: CountUpProps): ReactElement {
  const rootRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  // formatOptions is usually an inline object literal, so compare its contents.
  const formatKey = JSON.stringify(formatOptions ?? {});
  const format = useMemo(
    () =>
      createFormatter({
        locale,
        decimals: decimals ?? countDecimals(value),
        formatOptions: JSON.parse(formatKey) as Intl.NumberFormatOptions,
        prefix,
        suffix,
      }),
    [locale, decimals, value, formatKey, prefix, suffix],
  );
  const finalText = format(value);
  const fromText = format(from);

  useGSAP(
    () => {
      const root = rootRef.current;
      // React renders the number as a single text node. Changing that node's
      // value, rather than replacing it, keeps React's reference to it valid.
      const text = counterRef.current?.firstChild;
      if (!root || !(text instanceof Text)) return;
      registerScrollTrigger();

      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const { reducedMotion } = context.conditions as MotionConditions;

        // Reduced motion: the final value, as rendered, with no counting.
        if (reducedMotion) return;
        if (initiallyVisible === 'show' && isInOrAboveViewport(root)) return;

        const state = { current: from };
        text.nodeValue = fromText;
        gsap.to(state, {
          current: value,
          duration,
          delay,
          ease: 'power1.out',
          onUpdate: () => {
            text.nodeValue = format(state.current);
          },
          onComplete: () => {
            text.nodeValue = finalText;
          },
          scrollTrigger: { trigger: root, start: triggerStart(threshold), once: true },
        });

        // Runs when this branch is reverted: on unmount, on prop changes, or
        // when reduced motion is turned on mid-count.
        return () => {
          text.nodeValue = finalText;
        };
      });
    },
    {
      dependencies: [
        value,
        from,
        format,
        finalText,
        fromText,
        duration,
        delay,
        threshold,
        initiallyVisible,
      ],
      revertOnUpdate: true,
    },
  );

  return (
    <span ref={rootRef} {...rest}>
      <span style={visuallyHidden}>{finalText}</span>
      <span aria-hidden="true" style={stack}>
        <span style={sizer}>{fromText}</span>
        <span style={sizer}>{finalText}</span>
        <span ref={counterRef} style={counter}>
          {finalText}
        </span>
      </span>
    </span>
  );
}
