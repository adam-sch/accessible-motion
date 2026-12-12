# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `Reveal`: fades and slides content in on scroll.
- `Stagger`: animates its direct children in, one after another, on scroll.
- `CountUp`: counts a statistic up to its value on scroll. Screen readers get the final value only.
- `SplitHeadline`: animates a heading in by word or by line with SplitText. Screen readers read the whole heading while it is split, and the original markup is restored once it has animated.
- `LogoMarquee`: a continuously scrolling logo strip that pauses on hover, on focus, off screen, and with a visible pause button. Copies are `aria-hidden` and `inert`; with reduced motion and without JavaScript it is a static, wrapping list.
- `DrawPath`: draws an SVG's strokes on scroll with DrawSVG, once or scrubbed. Decorative SVGs are `aria-hidden`; with a `title` (and optional `description`) the SVG is an image with a name and description.
- `ParallaxMedia`: an image or video that drifts slightly with the scroll position inside a fixed, clipped frame. Still under reduced motion and without JavaScript.
- `PinnedSteps`: steps of text that scroll natively past a sticky panel showing the current step's media. No scroll-jacking; reading order is each step's heading, text and media.
- `InteractiveDiagram`: an SVG diagram whose regions highlight their entry in an always-visible details list on hover, focus or press. Regions are keyboard-focusable buttons after hydration and labelled images before it.
- `LottiePlayer`, from `accessible-motion/lottie`: plays a Lottie animation through the dotLottie player while it is on screen, with a play and pause button and a text alternative. Reduced motion shows a still frame. The player loads only when an animation is near the viewport, and `setWasmUrl()` self-hosts its renderer.
- A reduced-motion branch for each component through `gsap.matchMedia()`, switched live when the OS setting changes.
- Server-rendered final states, with no flash on hydration for content already on screen.
- Storybook with the a11y addon, interaction tests, and Playwright tests for reduced motion, JavaScript disabled, hydration and layout shift.
- Accessibility notes (`docs/accessibility.md`, also in Storybook): reduced-motion and no-JavaScript behavior per component, and the WCAG 2.2 criteria each one handles.
- README previews: a GIF of each component recorded from the demo page, with a still image for readers who prefer reduced motion.
- A GitHub Pages workflow that publishes Storybook and the demo page once the repository is public.
- Per-component bundle-size budgets with `size-limit`.
- A Next.js demo page for the fictional Acme Cloud, built as a static export from the library's output, with a JavaScript budget and Playwright checks.
