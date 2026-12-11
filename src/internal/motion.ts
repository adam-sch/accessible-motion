import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Conditions for `gsap.matchMedia()`. Exactly one of them matches at any
 * time, so every component defines a full-motion branch and a reduced-motion
 * branch. GSAP reverts one and runs the other when the OS setting changes,
 * without a reload.
 */
export const MOTION_CONDITIONS = {
  fullMotion: '(prefers-reduced-motion: no-preference)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;

export type MotionConditions = { [K in keyof typeof MOTION_CONDITIONS]: boolean };

/** Where content starts animating: when its top edge is 85% of the way down the viewport. */
export const DEFAULT_THRESHOLD = 0.85;

let fontRefreshQueued = false;

/**
 * Registers ScrollTrigger with GSAP. Components that use ScrollTrigger call
 * this themselves, so an app that never renders one doesn't load the plugin.
 * Safe to call on every mount.
 */
export function registerScrollTrigger(): void {
  gsap.registerPlugin(useGSAP, ScrollTrigger);

  if (fontRefreshQueued || typeof document === 'undefined' || !('fonts' in document)) return;
  fontRefreshQueued = true;
  // Web fonts change text metrics, which moves every trigger's start and end
  // positions. Recalculate them once the page's fonts have loaded.
  void document.fonts.ready.then(() => {
    ScrollTrigger.refresh();
  });
}

/** Clamps a viewport fraction to the 0–1 range. */
export function clampThreshold(threshold: number): number {
  if (Number.isNaN(threshold)) return DEFAULT_THRESHOLD;
  return Math.min(1, Math.max(0, threshold));
}

/** ScrollTrigger `start` for "the element's top reaches `threshold` of the viewport height". */
export function triggerStart(threshold: number): string {
  return `top ${clampThreshold(threshold) * 100}%`;
}

/**
 * True when any part of the element is on screen, or it has already been
 * scrolled past. Server-rendered content in that position has already been
 * seen, so hiding it to animate it back in would make it flash.
 */
export function isInOrAboveViewport(element: Element): boolean {
  return element.getBoundingClientRect().top < window.innerHeight;
}
