'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  useRef,
} from 'react';

import { registerScrollTrigger } from '../internal/motion';

export interface PinnedStep {
  /** The step's heading. */
  title: string;
  /** The step's text. */
  content: ReactNode;
  /** The image, video or illustration that goes with the step. */
  media: ReactNode;
}

export interface PinnedStepsProps extends HTMLAttributes<HTMLDivElement> {
  /** The steps, in reading order. */
  steps: PinnedStep[];
  /** Heading level for each step's title. Defaults to `'h3'`. */
  headingLevel?: 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  /** Crossfade time between one step's media and the next, in seconds. Defaults to `0.4`. */
  fade?: number;
}

/**
 * When the two-column, sticky layout is used: JavaScript is running, motion
 * is not reduced, and there is room for two columns. The stylesheet and the
 * GSAP setup use the same query, so the layout and the behavior always
 * match.
 */
const STICKY_QUERY = '(prefers-reduced-motion: no-preference) and (min-width: 48rem)';

/**
 * Layout. By default every step is its text followed by its media, in one
 * column. In the sticky layout, `display: contents` lets each step's text
 * take a row in the first column while every step's media shares one sticky
 * cell in the second, without changing the DOM (and reading) order.
 * `:where()` keeps specificity at zero, so a site's own styles win.
 */
const STYLES = `
:where([data-am-steps]) { display: grid; gap: 3rem; }
:where([data-am-step]) { display: grid; gap: 1.5rem; }
@media (scripting: enabled) and ${STICKY_QUERY} {
  :where([data-am-steps]) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 4rem; row-gap: 0;
  }
  :where([data-am-step]) { display: contents; }
  :where([data-am-step-text]) {
    grid-column: 1; grid-row: var(--am-step-row);
    display: flex; flex-direction: column; justify-content: center;
    min-height: var(--am-step-height, 70vh);
  }
  :where([data-am-step-media]) {
    grid-column: 2; grid-row: 1 / span var(--am-step-count);
    align-self: start; position: sticky; top: var(--am-steps-top, 15vh);
    z-index: calc(var(--am-step-count) - var(--am-step-row) + 1);
  }
}
`;

/**
 * A scrollytelling section: steps of text that scroll normally, beside a
 * sticky panel that shows the current step's media.
 *
 * - No scroll-jacking: the page scrolls natively, with CSS `position:
 *   sticky`. Nothing is pinned, snapped or slowed down.
 * - The DOM holds each step's heading, text and media in order, so screen
 *   readers and keyboard users get the steps in sequence.
 * - Without JavaScript, with reduced motion, and on narrow screens, each
 *   step's media sits under its text, and everything is visible.
 * - In the sticky layout, the media of the step in the middle of the
 *   viewport fades in. Focus inside a step makes it the current one, so
 *   focused content is never hidden.
 */
export function PinnedSteps({
  steps,
  headingLevel = 'h3',
  fade = 0.4,
  style,
  ...rest
}: PinnedStepsProps): ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const Heading = headingLevel;

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      registerScrollTrigger();

      const mm = gsap.matchMedia();
      mm.add(STICKY_QUERY, () => {
        const texts = Array.from(root.querySelectorAll<HTMLElement>('[data-am-step-text]'));
        const media = Array.from(root.querySelectorAll<HTMLElement>('[data-am-step-media]'));
        if (media.length < 2) return;

        let current = -1;
        const show = (index: number, duration = fade) => {
          if (index === current) return;
          current = index;
          media.forEach((item, i) => {
            const active = i === index;
            // Opacity only: hidden media stays in the accessibility tree and
            // in the tab order, in its step. It just can't catch clicks meant
            // for the visible media underneath.
            gsap.set(item, { pointerEvents: active ? 'auto' : 'none' });
            gsap.to(item, { opacity: active ? 1 : 0, duration, overwrite: true });
          });
        };

        // Start with the step nearest the middle of the viewport, without a fade.
        const middle = window.innerHeight / 2;
        const passed = texts.filter((text) => text.getBoundingClientRect().top < middle).length;
        show(Math.max(0, passed - 1), 0);

        texts.forEach((text, index) => {
          ScrollTrigger.create({
            trigger: text,
            start: 'top center',
            end: 'bottom center',
            onToggle: (self) => {
              if (self.isActive) show(index);
            },
          });
        });

        // Tabbing into a step's content, including its media, makes it the
        // current step, so the focused element is never invisible.
        const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-am-step]'));
        const onFocusIn = (event: FocusEvent) => {
          const index = steps.findIndex(
            (step) => event.target instanceof Node && step.contains(event.target),
          );
          if (index >= 0) show(index, 0);
        };
        root.addEventListener('focusin', onFocusIn);
        return () => {
          root.removeEventListener('focusin', onFocusIn);
        };
      });
    },
    { dependencies: [steps.length, fade], revertOnUpdate: true },
  );

  return (
    <div
      ref={rootRef}
      data-am-steps=""
      style={{ ...style, '--am-step-count': steps.length } as CSSProperties}
      {...rest}
    >
      <style href="accessible-motion-pinned-steps" precedence="default">
        {STYLES}
      </style>
      {steps.map((step, index) => (
        <div key={step.title} data-am-step="">
          <div data-am-step-text="" style={{ '--am-step-row': index + 1 } as CSSProperties}>
            <Heading>{step.title}</Heading>
            {step.content}
          </div>
          <div data-am-step-media="" style={{ '--am-step-row': index + 1 } as CSSProperties}>
            {step.media}
          </div>
        </div>
      ))}
    </div>
  );
}
