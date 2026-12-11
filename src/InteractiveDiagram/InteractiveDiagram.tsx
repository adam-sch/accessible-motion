'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { MOTION_CONDITIONS, type MotionConditions } from '../internal/motion';

export interface DiagramRegion {
  /** A unique, stable id for the region. */
  id: string;
  /** The region's name, read by screen readers and shown in the details list. */
  label: string;
  /** What the details list says about the region. */
  detail: ReactNode;
  /** The region's SVG shapes, in the diagram's `viewBox` coordinates. */
  shape: ReactNode;
}

export interface InteractiveDiagramProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** The diagram's caption, which also names it for screen readers. */
  title: string;
  /** The SVG `viewBox` the regions are drawn in. */
  viewBox: string;
  /** The diagram's regions, in the order keyboard users should visit them. */
  regions: DiagramRegion[];
  /** Decorative SVG drawn beneath the regions, such as connecting lines. Hidden from screen readers. */
  children?: ReactNode;
  /**
   * Opacity of the other regions while one is highlighted. Defaults to
   * `0.7`. Dimmed regions are still content: keep any text in them at a
   * contrast of at least 4.5:1 (WCAG 1.4.3). With the sample colors, `0.7`
   * gives 5.3:1 and `0.65` is the lowest that passes.
   */
  dim?: number;
}

/**
 * Region styles. Browsers draw the site's focus outline around the region's
 * bounding box; the focused region's shapes also get a thicker stroke, which
 * follows their outline. `:where()` keeps specificity at zero, so a site's
 * own styles win.
 */
const STYLES = `
:where([data-am-region]) { cursor: pointer; }
:where([data-am-region]:focus-visible) :is(rect, circle, ellipse, path, polygon, polyline) {
  stroke: var(--am-diagram-focus, currentColor); stroke-width: 3px;
}
:where([data-am-diagram-details]) { margin: 0; padding: 0; list-style: none; }
`;

const subscribeToNothing = () => () => undefined;

/**
 * `false` on the server and during hydration, `true` once the component has
 * hydrated. Regions only become buttons once there is script to handle them.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/**
 * An SVG diagram whose regions show their details on hover, on focus, and
 * when pressed.
 *
 * - Every region is in the tab order, and focusing it does exactly what
 *   hovering does: it highlights the region and marks its entry in the
 *   details list (`data-active`). Pressing it (click, Enter or Space) keeps
 *   it highlighted; Escape releases it.
 * - The details are an ordinary list under the diagram, always visible, so
 *   nothing appears or moves on hover, and everything is readable without
 *   JavaScript. Each region's details are its accessible description.
 * - Regions become buttons after hydration. Before that, and without
 *   JavaScript, they are labelled images.
 * - With `prefers-reduced-motion: reduce`, highlighting is instant.
 */
export function InteractiveDiagram({
  title,
  viewBox,
  regions,
  children,
  dim = 0.7,
  ...rest
}: InteractiveDiagramProps): ReactElement {
  const rootRef = useRef<HTMLElement>(null);
  const durationRef = useRef(0);
  const id = useId();
  const captionId = `${id}-caption`;
  const detailId = (region: DiagramRegion) => `${id}-detail-${region.id}`;

  const interactive = useHydrated();
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const active = hovered ?? focused ?? pinned;

  // Fade highlights in full motion; switch them instantly in reduced motion.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_CONDITIONS, (context) => {
      const { reducedMotion } = context.conditions as MotionConditions;
      durationRef.current = reducedMotion ? 0 : 0.25;
    });
  });

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      for (const region of root.querySelectorAll<SVGGElement>('[data-am-region]')) {
        const opacity = active === null || region.dataset.amRegion === active ? 1 : dim;
        gsap.to(region, { opacity, duration: durationRef.current, overwrite: true });
      }
    },
    { dependencies: [active, dim], scope: rootRef },
  );

  const toggle = (regionId: string) => {
    setPinned((current) => (current === regionId ? null : regionId));
  };

  const onKeyDown = (event: KeyboardEvent<SVGGElement>, regionId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle(regionId);
    } else if (event.key === 'Escape') {
      setPinned(null);
    }
  };

  return (
    <figure ref={rootRef} data-am-diagram="" aria-labelledby={captionId} {...rest}>
      <style href="accessible-motion-interactive-diagram" precedence="default">
        {STYLES}
      </style>
      <svg viewBox={viewBox} role="group" aria-labelledby={captionId}>
        {children && <g aria-hidden="true">{children}</g>}
        {regions.map((region) =>
          interactive ? (
            <g
              key={region.id}
              data-am-region={region.id}
              data-active={active === region.id ? '' : undefined}
              role="button"
              tabIndex={0}
              aria-label={region.label}
              aria-describedby={detailId(region)}
              aria-pressed={pinned === region.id}
              onPointerEnter={() => {
                setHovered(region.id);
              }}
              onPointerLeave={() => {
                setHovered(null);
              }}
              onFocus={() => {
                setFocused(region.id);
              }}
              onBlur={() => {
                setFocused(null);
              }}
              onClick={() => {
                toggle(region.id);
              }}
              onKeyDown={(event) => {
                onKeyDown(event, region.id);
              }}
            >
              {region.shape}
            </g>
          ) : (
            <g key={region.id} data-am-region={region.id} role="img" aria-label={region.label}>
              {region.shape}
            </g>
          ),
        )}
      </svg>
      <figcaption id={captionId}>{title}</figcaption>
      <ul data-am-diagram-details="">
        {regions.map((region) => (
          <li
            key={region.id}
            id={detailId(region)}
            data-active={active === region.id ? '' : undefined}
          >
            <strong>{region.label}</strong> {region.detail}
          </li>
        ))}
      </ul>
    </figure>
  );
}
