# 0007: PinnedSteps uses CSS sticky positioning, not ScrollTrigger pinning

- **Status:** accepted
- **Date:** 2026-12-10

## Context

A "pinned steps" section keeps one panel on screen while several steps of text scroll past it. A common way to build one is ScrollTrigger's `pin`, often with `snap`. That approach:

- adds spacing to the page while pinned, and takes control of how far each scroll moves the content. Snapping and scrubbed pins are forms of scroll-jacking. They break the link between the wheel or keyboard and what moves on screen, which is disorienting and can make content hard to reach.
- usually moves the steps' media into a separate panel, away from the text it belongs to, so the reading order no longer matches the steps.

## Decision

- The page always scrolls natively. The panel stays in place with CSS `position: sticky`. Nothing is pinned, snapped or scrubbed.
- The DOM is each step in order: heading, text, then media. In the two-column layout, each step's wrapper uses `display: contents`, so its text takes a row in the first column and its media joins one shared sticky cell in the second. Screen readers and the tab order follow the DOM, so they still meet each step's media right after its text.
- The wrappers are generic `div`s. `display: contents` doesn't change the semantics of the headings, paragraphs and figures inside them.
- One media query decides the layout in CSS and the behavior in JavaScript: scripting enabled, no reduced motion, and at least `48rem` wide. Otherwise each step's media sits under its text, and everything is visible.
- In the sticky layout, a ScrollTrigger on each step's text fades in that step's media when the text reaches the middle of the viewport. Only opacity changes. Hidden media stays in the accessibility tree and the tab order, and can't catch clicks. Focus inside a step, including a link in its media, makes that step current.

## Consequences

- Playwright checks that a wheel scroll of 300 px moves the page exactly 300 px inside the section, and that the accessibility tree reads heading, text and media for each step in order.
- Without JavaScript, with reduced motion, and on narrow screens, the section is an ordinary list of steps.
- If JavaScript is enabled but fails to load, the sticky layout still applies, showing the first step's media while every step's text scrolls past. The text stays readable.
