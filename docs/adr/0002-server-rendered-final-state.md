# 0002: Server-rendered HTML is the final state

- **Status:** accepted
- **Date:** 2026-12-04

## Context

Scroll animations usually start from a hidden state: `opacity: 0` and an offset. Rendering that state on the server, inline or with a stylesheet, means content stays invisible if JavaScript is slow, blocked or broken, and search engines and no-JS readers get a blank section.

Rendering the final state on the server and hiding it on the client avoids that, but adds a different problem. Content the user can already see would disappear on hydration and fade back in.

## Decision

- Components render no animation styles on the server. The markup is the final, readable state.
- Starting styles are applied on the client, inside `useGSAP()`. That runs in a layout effect, before the browser paints the hydrated tree. The tweens that set them use `lazy: false`: GSAP otherwise batches a `from()` tween's starting values to the end of the tick, which a busy browser can paint before.
- Content that is already on screen, or scrolled past, when a component mounts is left alone (`initiallyVisible="show"`, the default). Only content below the fold is hidden and animated in. Client-only views can opt in to animating on-screen content with `initiallyVisible="animate"`.
- Only `opacity` and `transform` are animated, and `CountUp` reserves the width of its widest text, so no animation moves surrounding content. When a reveal finishes, its inline styles are cleared, so no transform is left behind to create a new containing block.
- If keyboard focus moves into content that hasn't animated yet, the animation finishes immediately, so a focused element is never invisible.

## Consequences

- Without JavaScript, or when the bundle fails to load, every component shows its content. Playwright checks both cases on a pre-rendered page.
- Above-the-fold content on a server-rendered page doesn't animate. That is deliberate: animating it would mean hiding text the user may already be reading.
- The end-to-end suite samples painted frames to check that nothing visible is ever hidden again, and that the layout-shift score is 0.
