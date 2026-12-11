import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { RefObject } from 'react';

import {
  MOTION_CONDITIONS,
  type MotionConditions,
  isInOrAboveViewport,
  registerScrollTrigger,
  triggerStart,
} from './motion';

/** The direction content moves as it appears. `'none'` fades without moving. */
export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';

/**
 * What to do with content that is already on screen (or scrolled past) when
 * the component mounts.
 * - `'show'` leaves it in its final state. Use this for server-rendered
 *   pages, where the user has already seen the content before hydration.
 * - `'animate'` animates it straight away. Use this for content that only
 *   exists on the client, such as a view rendered after navigation.
 */
export type InitiallyVisible = 'show' | 'animate';

export interface ScrollRevealOptions {
  /** `'self'` animates the container; `'children'` animates its direct children in turn. */
  targets: 'self' | 'children';
  direction: RevealDirection;
  distance: number;
  duration: number;
  delay: number;
  stagger: number;
  threshold: number;
  initiallyVisible: InitiallyVisible;
}

function startOffset(direction: RevealDirection, distance: number): { x: number; y: number } {
  switch (direction) {
    case 'up':
      return { x: 0, y: distance };
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
    case 'none':
      return { x: 0, y: 0 };
  }
}

/**
 * Fades and slides content in when it scrolls into view. Shared by `Reveal`
 * and `Stagger`.
 *
 * - The server-rendered markup is the final state. Starting styles are only
 *   applied here, on the client, so nothing stays hidden if JavaScript fails.
 * - Only `opacity` and `transform` change, so the animation never moves
 *   surrounding content (no layout shift).
 * - Everything is created inside `useGSAP()`, which reverts it on unmount.
 */
export function useScrollReveal(
  container: RefObject<HTMLElement | null>,
  options: ScrollRevealOptions,
): void {
  const { targets, direction, distance, duration, delay, stagger, threshold, initiallyVisible } =
    options;

  useGSAP(
    () => {
      const root = container.current;
      if (!root) return;
      registerScrollTrigger();

      // Created inside the useGSAP context, so it is reverted with it.
      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS, (context) => {
        const { reducedMotion } = context.conditions as MotionConditions;

        // Reduced motion: the content stays exactly as the server rendered
        // it. Nothing is hidden, moved or tied to scrolling. If the setting
        // changes while the page is open, GSAP reverts the full-motion branch
        // and the content snaps to this state.
        if (reducedMotion) return;

        // Don't hide what the user may already have read.
        if (initiallyVisible === 'show' && isInOrAboveViewport(root)) return;

        const elements = targets === 'self' ? [root] : Array.from(root.children);
        if (elements.length === 0) return;

        const tween = gsap.from(elements, {
          ...startOffset(direction, distance),
          opacity: 0,
          duration,
          delay,
          stagger,
          ease: 'power2.out',
          // Write the starting state now, before the first paint, instead of
          // GSAP's default of batching it to the end of the tick.
          lazy: false,
          // Leave no inline transform behind: a lingering transform creates a
          // containing block that breaks position: fixed descendants.
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: root, start: triggerStart(threshold), once: true },
        });

        // A keyboard user can tab to a link before it has scrolled far enough
        // to animate in. Finish the animation the moment focus moves inside,
        // so a focused element is never invisible.
        const finish = () => {
          // Stop listening to scroll, but keep the tween so it can finish.
          tween.scrollTrigger?.kill(false, true);
          tween.progress(1);
        };
        root.addEventListener('focusin', finish, { once: true });
        return () => {
          root.removeEventListener('focusin', finish);
        };
      });
    },
    {
      scope: container,
      dependencies: [
        targets,
        direction,
        distance,
        duration,
        delay,
        stagger,
        threshold,
        initiallyVisible,
      ],
      revertOnUpdate: true,
    },
  );
}
