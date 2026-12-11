'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  Children,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { MOTION_CONDITIONS, type MotionConditions } from '../internal/motion';
import { visuallyHidden } from '../internal/visually-hidden';

export interface LogoMarqueeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The logos. Each child becomes one list item. */
  children: ReactNode;
  /** Accessible name for the list of logos, such as `'Customers'`. */
  label: string;
  /** Scrolling speed, in pixels per second. Defaults to `40`. */
  speed?: number;
  /** Direction the logos move. Defaults to `'left'`. */
  direction?: 'left' | 'right';
  /** Space between logos, as a CSS length. Defaults to `'3rem'`. */
  gap?: string;
  /** Accessible name of the button while the logos are moving. Defaults to `'Pause logos'`. */
  pauseLabel?: string;
  /** Accessible name of the button while the logos are paused. Defaults to `'Play logos'`. */
  playLabel?: string;
  /** Class for the pause button, to restyle it. */
  buttonClassName?: string;
}

/**
 * Layout for the static and moving states. Shipped as a hoisted, deduplicated
 * stylesheet (React 19 `<style href precedence>`), because the moving layout
 * has to be chosen with a media query before the page hydrates.
 *
 * - Without JavaScript, or with reduced motion, the logos wrap onto as many
 *   rows as they need, so every one is visible.
 * - With JavaScript and full motion, they sit on one clipped row from the
 *   first paint, so switching to the moving state shifts no layout.
 *
 * `:where()` keeps specificity at zero, so a site's own styles win.
 */
const STYLES = `
:where([data-am-marquee]) { position: relative; }
:where([data-am-marquee-list]) {
  display: flex; flex-wrap: wrap; justify-content: center; align-items: center;
  gap: var(--am-marquee-gap); margin: 0; padding: 0; list-style: none;
}
:where([data-am-marquee-list]) > li { flex: none; }
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  :where([data-am-marquee-viewport]) { overflow: clip; }
  :where([data-am-marquee-track]) { display: flex; width: max-content; }
  :where([data-am-marquee-list]) {
    flex-wrap: nowrap; justify-content: flex-start; padding-inline-end: var(--am-marquee-gap);
  }
}
:where([data-am-marquee-button]) {
  position: absolute; inset-inline-end: 0; inset-block-start: 50%; translate: 0 -50%;
  display: grid; place-items: center; width: 2.5rem; height: 2.5rem; padding: 0;
  border: 1px solid currentColor; border-radius: 50%; background: Canvas; color: CanvasText;
  cursor: pointer;
}
`;

/** Widths that decide how far the track moves and how many copies fill the gap. */
interface Measurements {
  /** One list's width, including the trailing gap: one full loop. */
  loop: number;
  viewport: number;
}

/**
 * A continuously scrolling strip of logos.
 *
 * - Pauses while the pointer is over the logos, while focus is on one of
 *   them, and while the strip is off screen. A visible button pauses and plays it (WCAG 2.2.2,
 *   Pause, Stop, Hide); once paused with the button, it stays paused.
 * - Only the first list is exposed to screen readers. The copies that make
 *   the loop seamless are added on the client, `aria-hidden` and `inert`.
 * - Focusing a logo link brings it into view before pausing.
 * - With `prefers-reduced-motion: reduce`, and without JavaScript, the logos
 *   are a static list that wraps onto more rows as needed.
 */
export function LogoMarquee({
  children,
  label,
  speed = 40,
  direction = 'left',
  gap = '3rem',
  pauseLabel = 'Pause logos',
  playLabel = 'Play logos',
  buttonClassName,
  style,
  ...rest
}: LogoMarqueeProps): ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [moving, setMoving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [size, setSize] = useState<Measurements>({ loop: 0, viewport: 0 });

  // Read by the GSAP setup below without rebuilding the tween.
  const pausedRef = useRef(paused);
  const syncRef = useRef<() => void>(() => undefined);
  const progressRef = useRef(0);

  // Full motion or not. The layout follows the same media query in CSS.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_CONDITIONS, (context) => {
      const { reducedMotion } = context.conditions as MotionConditions;
      if (reducedMotion) return;
      setMoving(true);
      return () => {
        setMoving(false);
      };
    });
  });

  // Measure once moving, and again whenever the strip or the logos resize.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const list = listRef.current;
    if (!moving || !viewport || !list) return;
    const measure = () => {
      setSize({ loop: list.offsetWidth, viewport: viewport.clientWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(list);
    return () => {
      observer.disconnect();
    };
  }, [moving]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      const list = listRef.current;
      if (!moving || size.loop === 0 || !root || !viewport || !track || !list) return;
      const [from, to] = direction === 'left' ? [0, -size.loop] : [-size.loop, 0];
      const tween = gsap.fromTo(
        track,
        { x: from },
        { x: to, duration: size.loop / speed, ease: 'none', repeat: -1, paused: true },
      );
      // Pick up where it was before a resize rebuilt it.
      tween.progress(progressRef.current);

      let hovered = false;
      let focused = false;
      let onScreen = false;
      const sync = () => {
        const play = onScreen && !hovered && !focused && !pausedRef.current;
        if (play) tween.play();
        else tween.pause();
      };
      syncRef.current = sync;

      // Off screen, there's nothing to see: stop updating every frame. The
      // observer reports the starting state as well as every change.
      const visibility = new IntersectionObserver(([entry]) => {
        onScreen = entry?.isIntersecting ?? false;
        sync();
      });
      visibility.observe(root);

      const onPointerEnter = () => {
        hovered = true;
        sync();
      };
      const onPointerLeave = () => {
        hovered = false;
        sync();
      };
      const onFocusIn = (event: FocusEvent) => {
        focused = true;
        sync();
        // A focused logo link may be clipped or about to slide out. Move the
        // strip so the focused item starts at the left edge.
        const item = event.target instanceof Element ? event.target.closest('li') : null;
        if (!item || item.parentElement !== list) return;
        const itemBox = item.getBoundingClientRect();
        const viewportBox = viewport.getBoundingClientRect();
        if (itemBox.left >= viewportBox.left && itemBox.right <= viewportBox.right) return;
        const offset = item.offsetLeft / size.loop;
        tween.progress(direction === 'left' ? offset : 1 - offset);
      };
      const onFocusOut = (event: FocusEvent) => {
        if (event.relatedTarget instanceof Node && viewport.contains(event.relatedTarget)) return;
        focused = false;
        sync();
      };
      // Hover and focus pause the logos, not the button: pressing Play has to
      // start them even though the pointer, or focus, is on the button.
      viewport.addEventListener('pointerenter', onPointerEnter);
      viewport.addEventListener('pointerleave', onPointerLeave);
      viewport.addEventListener('focusin', onFocusIn);
      viewport.addEventListener('focusout', onFocusOut);

      return () => {
        progressRef.current = tween.progress();
        syncRef.current = () => undefined;
        visibility.disconnect();
        viewport.removeEventListener('pointerenter', onPointerEnter);
        viewport.removeEventListener('pointerleave', onPointerLeave);
        viewport.removeEventListener('focusin', onFocusIn);
        viewport.removeEventListener('focusout', onFocusOut);
      };
    },
    { dependencies: [moving, size.loop, speed, direction], revertOnUpdate: true },
  );

  const togglePaused = () => {
    pausedRef.current = !paused;
    setPaused(!paused);
    syncRef.current();
  };

  // Enough copies to fill the strip while the first list scrolls out of view.
  const copies = moving && size.loop > 0 ? Math.ceil(size.viewport / size.loop) : 0;
  const items = Children.map(children, (child) => <li>{child}</li>);

  return (
    <div
      ref={rootRef}
      data-am-marquee=""
      style={{ ...style, '--am-marquee-gap': gap } as CSSProperties}
      {...rest}
    >
      <style href="accessible-motion-logo-marquee" precedence="default">
        {STYLES}
      </style>
      <div ref={viewportRef} data-am-marquee-viewport="">
        <div ref={trackRef} data-am-marquee-track="">
          <ul ref={listRef} aria-label={label} data-am-marquee-list="">
            {items}
          </ul>
          {Array.from({ length: copies }, (_, copy) => (
            <ul key={copy} aria-hidden="true" inert data-am-marquee-list="">
              {items}
            </ul>
          ))}
        </div>
      </div>
      {moving && (
        <button
          type="button"
          className={buttonClassName}
          data-am-marquee-button=""
          onClick={togglePaused}
        >
          <PlayPauseIcon playing={!paused} />
          <span style={visuallyHidden}>{paused ? playLabel : pauseLabel}</span>
        </button>
      )}
    </div>
  );
}

/** Two bars while playing (press to pause), a triangle while paused (press to play). */
function PlayPauseIcon({ playing }: { playing: boolean }): ReactElement {
  return (
    <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16">
      {playing ? (
        <path d="M4 2h3v12H4zM9 2h3v12H9z" fill="currentColor" />
      ) : (
        <path d="M4 2l10 6-10 6z" fill="currentColor" />
      )}
    </svg>
  );
}
