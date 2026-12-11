# 0003: An explicit reduced-motion branch for every component

- **Status:** accepted
- **Date:** 2026-12-04

## Context

`prefers-reduced-motion: reduce` is a request to avoid non-essential motion (WCAG 2.3.3, Animation from Interactions). A common implementation is a global "skip all animations" switch. That leaves each component's reduced-motion behavior undefined: for example, whether content waits on scroll position, or whether a counter shows `0` or the final number.

## Decision

- Each component calls `gsap.matchMedia()` with two conditions, `fullMotion` (`no-preference`) and `reducedMotion` (`reduce`), and handles both explicitly.
- The `gsap.matchMedia()` instance is created inside `useGSAP()`, so it is reverted with the component.
- Reduced-motion behavior per component:

| Component            | Reduced motion                                                                   |
| -------------------- | -------------------------------------------------------------------------------- |
| `Reveal`             | Content is shown in place. No movement, no fade, no ScrollTrigger.               |
| `Stagger`            | Every child is shown in place. No movement, no fade, no ScrollTrigger.           |
| `CountUp`            | The final value is shown. No counting.                                           |
| `SplitHeadline`      | The heading is never split. It is shown as rendered.                             |
| `LogoMarquee`        | A static list of logos that wraps onto more rows. No copies and no pause button. |
| `DrawPath`           | The SVG is shown fully drawn. No dashes, no ScrollTrigger.                       |
| `ParallaxMedia`      | A still, centered crop. No ScrollTrigger.                                        |
| `PinnedSteps`        | Each step's media sits under its text. No sticky panel, no fades.                |
| `InteractiveDiagram` | Highlighting is instant, with no fade.                                           |
| `LottiePlayer`       | A still frame (`staticFrame`). It plays only when the play button is pressed.    |

- When the setting changes while the page is open, GSAP reverts the full-motion branch and runs the reduced-motion one, so hidden content appears and a counter jumps to its final value without a reload.

## Consequences

- With reduced motion on, no content depends on scroll position or timing. Playwright checks every story and the fixture page with `reducedMotion: 'reduce'` for anything left transparent or transformed, before and after scrolling.
- A gentler option, such as a short fade with no movement, would be an opt-in prop, not the default.
