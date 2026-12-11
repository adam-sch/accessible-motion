'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { type ReactElement, type ReactNode, type SVGProps, useId, useRef } from 'react';

import {
  DEFAULT_THRESHOLD,
  isInOrAboveViewport,
  MOTION_CONDITIONS,
  type MotionConditions,
  registerScrollTrigger,
  triggerStart,
} from '../internal/motion';
import type { InitiallyVisible } from '../internal/use-scroll-reveal';

/** Shapes DrawSVG can draw. */
const DRAWABLE = 'path, line, polyline, polygon, rect, circle, ellipse';

export interface DrawPathProps extends Omit<SVGProps<SVGSVGElement>, 'children' | 'ref'> {
  /** The SVG's shapes. Every stroked shape is drawn unless `selector` narrows it. */
  children: ReactNode;
  /**
   * A short text alternative. With a title, the SVG is an image with that
   * name; without one, it is treated as decorative and hidden from screen
   * readers.
   */
  title?: string;
  /** A longer description, read after the title. Only used with `title`. */
  description?: string;
  /** CSS selector for the shapes to draw. Defaults to every drawable shape. */
  selector?: string;
  /** Drawing time in seconds. Defaults to `1.5`. Ignored when `scrub` is set. */
  duration?: number;
  /** Delay before drawing starts, in seconds. Defaults to `0`. Ignored when `scrub` is set. */
  delay?: number;
  /** Seconds between one shape starting and the next. Defaults to `0`. */
  stagger?: number;
  /**
   * Tie drawing to the scroll position instead of playing it once: the path
   * draws as the SVG moves from `threshold` to the middle of the viewport,
   * and undraws when scrolling back. Defaults to `false`.
   */
  scrub?: boolean;
  /**
   * How far down the viewport the SVG's top edge must reach before it draws,
   * from `0` (top) to `1` (bottom). Defaults to `0.85`.
   */
  threshold?: number;
  /**
   * What to do when the SVG is already on screen at mount. Defaults to
   * `'show'`, which leaves the server-rendered, fully drawn SVG alone.
   */
  initiallyVisible?: InitiallyVisible;
}

/**
 * Draws an SVG's strokes when it scrolls into view, with GSAP's DrawSVG.
 *
 * - The server renders the SVG fully drawn. Strokes are only hidden on the
 *   client, inside `useGSAP()`, so the drawing is complete without JavaScript.
 * - Decorative by default: `aria-hidden` and not focusable. Pass `title`, and
 *   optionally `description`, to make it an image with a name and a
 *   description.
 * - Only stroke dashes change, which repaints the stroke but moves nothing.
 * - With `prefers-reduced-motion: reduce`, the SVG is shown fully drawn.
 */
export function DrawPath({
  children,
  title,
  description,
  selector = DRAWABLE,
  duration = 1.5,
  delay = 0,
  stagger = 0,
  scrub = false,
  threshold = DEFAULT_THRESHOLD,
  initiallyVisible = 'show',
  ...rest
}: DrawPathProps): ReactElement {
  const ref = useRef<SVGSVGElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  useGSAP(
    () => {
      const svg = ref.current;
      if (!svg) return;
      registerScrollTrigger();
      gsap.registerPlugin(DrawSVGPlugin);

      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const { reducedMotion } = context.conditions as MotionConditions;

        // Reduced motion: fully drawn, as rendered.
        if (reducedMotion) return;
        if (initiallyVisible === 'show' && isInOrAboveViewport(svg)) return;

        const shapes = Array.from(svg.querySelectorAll(selector));
        if (shapes.length === 0) return;

        gsap.from(shapes, {
          drawSVG: 0,
          ease: scrub ? 'none' : 'power1.inOut',
          // Write the starting state now, before the first paint, instead of
          // GSAP's default of batching it to the end of the tick.
          lazy: false,

          duration,
          delay: scrub ? 0 : delay,
          stagger,
          // Leave no dash pattern behind once a one-off drawing is done, so
          // the stroke is exactly as authored. A scrubbed drawing can be
          // reversed, so it keeps its dashes.
          onComplete: scrub
            ? undefined
            : () => {
                for (const shape of shapes) {
                  if (shape instanceof SVGElement) {
                    shape.style.removeProperty('stroke-dasharray');
                    shape.style.removeProperty('stroke-dashoffset');
                  }
                }
              },
          scrollTrigger: scrub
            ? { trigger: svg, start: triggerStart(threshold), end: 'center 50%', scrub: true }
            : { trigger: svg, start: triggerStart(threshold), once: true },
        });
      });
    },
    {
      dependencies: [selector, duration, delay, stagger, scrub, threshold, initiallyVisible],
      revertOnUpdate: true,
    },
  );

  const accessibility = title
    ? {
        role: 'img',
        'aria-labelledby': titleId,
        'aria-describedby': description ? descriptionId : undefined,
      }
    : { 'aria-hidden': true, focusable: false };

  return (
    <svg ref={ref} {...accessibility} {...rest}>
      {title && <title id={titleId}>{title}</title>}
      {title && description && <desc id={descriptionId}>{description}</desc>}
      {children}
    </svg>
  );
}
