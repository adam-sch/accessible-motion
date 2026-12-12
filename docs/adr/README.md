# Architecture decision records

Short records of decisions that shape how the components work. Each one lists the context, the decision and its consequences.

| ADR                                                     | Decision                                                                                             |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [0001](./0001-build-with-tsdown.md)                     | Build with tsdown, as unbundled ESM with GSAP and React as peer dependencies                         |
| [0002](./0002-server-rendered-final-state.md)           | Server-rendered HTML is the final state of every animation                                           |
| [0003](./0003-reduced-motion-branches.md)               | Every component has an explicit reduced-motion branch through `gsap.matchMedia()`                    |
| [0004](./0004-test-in-a-real-browser.md)                | Test animation behavior in a real browser                                                            |
| [0005](./0005-split-text-screen-reader-copy.md)         | Split headings keep a visually hidden copy of their text for screen readers                          |
| [0006](./0006-logo-marquee-layout-and-pausing.md)       | `LogoMarquee` picks its layout in CSS and pauses on hover, focus, off screen and a button            |
| [0007](./0007-pinned-steps-with-css-sticky.md)          | `PinnedSteps` uses CSS sticky positioning and native scrolling, not ScrollTrigger pinning            |
| [0008](./0008-diagram-details-always-visible.md)        | `InteractiveDiagram` keeps its details in a visible list; hover, focus and press share one state     |
| [0009](./0009-lottie-player-entry-point-and-loading.md) | `LottiePlayer` has its own entry point and loads the dotLottie player only when an animation is near |
