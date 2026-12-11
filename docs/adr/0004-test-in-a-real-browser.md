# 0004: Test animation behavior in a real browser

- **Status:** accepted
- **Date:** 2026-12-04

## Context

Scroll animations depend on layout, scroll position, `matchMedia` and `requestAnimationFrame`. jsdom implements none of these faithfully, so tests that pass there say little about what users see.

## Decision

- Unit tests run in Chromium with Vitest browser mode, in React Strict Mode. Reduced motion is emulated through the Chrome DevTools Protocol, so GSAP's real media-query listeners fire.
- Every Storybook story runs as a test through the Storybook Vitest addon: its play function (interaction test) and an axe scan, with violations treated as failures.
- Playwright runs against build output:
  - the built Storybook, checking every story's final state with and without reduced motion;
  - a small pre-rendered fixture page, checking no-JavaScript rendering, a failed script load, hydration without a flash, the layout-shift score, the accessibility tree mid-animation, and axe.

## Consequences

- Tests need a Chromium binary. CI installs it with `playwright install --with-deps chromium`.
- The end-to-end suite only runs Chromium for now.
