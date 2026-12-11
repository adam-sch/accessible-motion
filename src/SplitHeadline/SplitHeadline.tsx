'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { type HTMLAttributes, type ReactElement, useRef } from 'react';

import {
  DEFAULT_THRESHOLD,
  isInOrAboveViewport,
  MOTION_CONDITIONS,
  type MotionConditions,
  registerScrollTrigger,
  triggerStart,
} from '../internal/motion';
import type { InitiallyVisible } from '../internal/use-scroll-reveal';
import { visuallyHidden } from '../internal/visually-hidden';

/** Heading levels `SplitHeadline` can render. */
export type SplitHeadlineElement = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

/** How the heading is split: one animated piece per word, or per rendered line. */
export type SplitBy = 'words' | 'lines';

export interface SplitHeadlineProps extends Omit<HTMLAttributes<HTMLHeadingElement>, 'children'> {
  /**
   * The heading text. Plain text only: splitting rebuilds the heading's
   * markup, which would break links or other interactive content inside it.
   */
  children: string;
  /** Heading level to render. Defaults to `'h2'`. */
  as?: SplitHeadlineElement;
  /** Split into words or into rendered lines. Defaults to `'words'`. */
  by?: SplitBy;
  /**
   * Clip each piece to its own box, so it slides up from behind an invisible
   * edge instead of fading in. Defaults to `false`.
   */
  mask?: boolean;
  /** Length of each piece's animation, in seconds. Defaults to `0.6`. */
  duration?: number;
  /** Seconds between one piece starting and the next. Defaults to `0.06` for words and `0.12` for lines. */
  stagger?: number;
  /** Delay before the first piece starts, in seconds. Defaults to `0`. */
  delay?: number;
  /**
   * How far down the viewport the heading's top edge must reach before it
   * animates, from `0` (top) to `1` (bottom). Defaults to `0.85`.
   */
  threshold?: number;
  /**
   * What to do when the heading is already on screen at mount. Defaults to
   * `'show'`, which leaves server-rendered text alone.
   */
  initiallyVisible?: InitiallyVisible;
}

/**
 * Animates a heading in, word by word or line by line, when it scrolls into
 * view. Built on GSAP's SplitText.
 *
 * - The server renders the heading as plain text. It is only split on the
 *   client, just before it animates, and the original markup is restored as
 *   soon as the animation ends.
 * - While split, the split pieces are `aria-hidden` and a visually hidden copy
 *   of the full text sits in the heading, so screen readers read the heading
 *   as one phrase rather than as separate words.
 * - With `prefers-reduced-motion: reduce`, the heading is never split.
 */
export function SplitHeadline({
  as = 'h2',
  by = 'words',
  mask = false,
  duration = 0.6,
  stagger,
  delay = 0,
  threshold = DEFAULT_THRESHOLD,
  initiallyVisible = 'show',
  children,
  ...rest
}: SplitHeadlineProps): ReactElement {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const pieceStagger = stagger ?? (by === 'lines' ? 0.12 : 0.06);

  useGSAP(
    () => {
      const heading = headingRef.current;
      const text = textRef.current;
      if (!heading || !text) return;
      registerScrollTrigger();
      gsap.registerPlugin(SplitText);

      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const { reducedMotion } = context.conditions as MotionConditions;

        // Reduced motion: the heading stays as rendered and is never split.
        if (reducedMotion) return;
        if (initiallyVisible === 'show' && isInOrAboveViewport(heading)) return;

        // SplitText's own `aria: 'auto'` puts an aria-label on the split
        // element and hides the pieces. Support for aria-label on headings
        // and generic elements varies between screen readers, so the full
        // text stays in the heading as real (visually hidden) text instead.
        const label = document.createElement('span');
        label.textContent = children;
        Object.assign(label.style, visuallyHidden);
        heading.append(label);

        const split = SplitText.create(text, {
          type: by,
          tag: 'span',
          aria: 'hidden',
          mask: mask ? by : undefined,
          // Line breaks depend on the font and the width, so re-split lines
          // when fonts load or the heading resizes before it animates.
          autoSplit: by === 'lines',
          // Returning the tween lets SplitText revert it and pick it up at the
          // same point after a re-split. Tweens are thenable, which this rule
          // mistakes for a promise.
          // eslint-disable-next-line @typescript-eslint/no-misused-promises
          onSplit: (self) =>
            gsap.from(by === 'lines' ? self.lines : self.words, {
              yPercent: mask ? 100 : 40,
              opacity: mask ? 1 : 0,
              // Write the starting state now, before the first paint, instead
              // of GSAP's default of batching it to the end of the tick.
              lazy: false,
              duration,
              delay,
              stagger: pieceStagger,
              ease: 'power3.out',
              scrollTrigger: { trigger: heading, start: triggerStart(threshold), once: true },
              // Hand the heading back to its original markup once it's done.
              onComplete: restore,
            }),
        });

        function restore() {
          if (split.isSplit) split.revert();
          label.remove();
        }

        // Runs on unmount, on prop changes, and when reduced motion is turned
        // on before the heading has animated.
        return restore;
      });
    },
    {
      dependencies: [
        children,
        by,
        mask,
        duration,
        pieceStagger,
        delay,
        threshold,
        initiallyVisible,
      ],
      revertOnUpdate: true,
    },
  );

  const Tag = as;
  return (
    <Tag ref={headingRef} {...rest}>
      {/*
        SplitText replaces the text nodes inside this span, so React's own
        references to them go stale. Keying the span by its text makes React
        replace the whole span, rather than edit a stale node, when the text
        changes.
      */}
      <span key={children} ref={textRef}>
        {children}
      </span>
    </Tag>
  );
}
