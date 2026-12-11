'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { type CSSProperties, type HTMLAttributes, type ReactElement, useRef } from 'react';

import {
  MOTION_CONDITIONS,
  type MotionConditions,
  registerScrollTrigger,
} from '../internal/motion';

export interface ParallaxMediaProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The image, picture or video. It is stretched to fill the frame with
   * `object-fit: cover`.
   */
  children: ReactElement;
  /**
   * The frame's aspect ratio, as a CSS value such as `'16 / 9'`. Give the
   * frame a size, through this or your own styles, so it never depends on
   * the media loading.
   */
  aspectRatio?: string;
  /**
   * How far the media drifts, as a fraction of the frame's height. The media
   * is this much taller than the frame, so no edge ever shows. Defaults to
   * `0.12`; values are clamped to 0–0.5.
   */
  strength?: number;
}

/**
 * Layout for the frame. The media layer is taller than the frame by
 * `--am-parallax-strength` and centered, so the server-rendered state is a
 * centered crop, like `object-fit: cover`, with or without JavaScript.
 * `:where()` keeps specificity at zero, so a site's own styles win.
 */
const STYLES = `
:where([data-am-parallax]) { position: relative; overflow: clip; }
:where([data-am-parallax-layer]) {
  position: absolute; inset-inline: 0;
  inset-block: calc(var(--am-parallax-strength) * -50%);
}
:where([data-am-parallax-layer]) > * {
  display: block; width: 100%; height: 100%; object-fit: cover;
}
`;

/**
 * An image or video that drifts slightly as the page scrolls past it.
 *
 * - The motion follows the scroll position (it is scrubbed): nothing moves on
 *   its own, and nothing moves while the page is still.
 * - Only the media layer's `transform` changes, inside a clipped frame of a
 *   fixed size, so surrounding content never moves.
 * - With `prefers-reduced-motion: reduce`, and without JavaScript, the media
 *   is a still, centered crop.
 */
export function ParallaxMedia({
  children,
  aspectRatio,
  strength = 0.12,
  style,
  ...rest
}: ParallaxMediaProps): ReactElement {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const amount = Math.min(0.5, Math.max(0, Number.isNaN(strength) ? 0 : strength));

  useGSAP(
    () => {
      const frame = frameRef.current;
      const layer = layerRef.current;
      if (!frame || !layer || amount === 0) return;
      registerScrollTrigger();

      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const { reducedMotion } = context.conditions as MotionConditions;

        // Reduced motion: a still, centered crop.
        if (reducedMotion) return;

        // The layer overhangs the frame by half of `amount` at each edge.
        // Moving it by up to that much, measured as a percentage of the
        // layer's own (taller) height, never uncovers an edge.
        const travel = ((amount / 2) * 100) / (1 + amount);
        gsap.fromTo(
          layer,
          { yPercent: -travel },
          {
            yPercent: travel,
            ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });
    },
    { dependencies: [amount], revertOnUpdate: true },
  );

  return (
    <div
      ref={frameRef}
      data-am-parallax=""
      style={{ aspectRatio, ...style, '--am-parallax-strength': amount } as CSSProperties}
      {...rest}
    >
      <style href="accessible-motion-parallax-media" precedence="default">
        {STYLES}
      </style>
      <div ref={layerRef} data-am-parallax-layer="">
        {children}
      </div>
    </div>
  );
}
