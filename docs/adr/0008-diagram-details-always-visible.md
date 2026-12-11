# 0008: InteractiveDiagram keeps its details in a visible list

- **Status:** accepted
- **Date:** 2026-12-10

## Context

Interactive diagrams usually show a region's details in a tooltip or popover on hover. That pattern has several problems:

- The details exist only while something is hovered, so keyboard, touch and screen reader users depend on extra wiring to reach them.
- A popover that appears or resizes moves content, and nothing is readable without JavaScript.
- Hover often gets more behavior than focus, which breaks WCAG 1.4.13 (Content on Hover or Focus) and 2.1.1 (Keyboard).

## Decision

- Each region's details live in an ordinary list under the diagram. The list is always visible, in the regions' order, so nothing appears, disappears or moves on hover.
- Hovering a region, focusing it, or pressing it all do one thing: they mark the region and its list entry as active. The other regions are dimmed and the entry gets `data-active` for styling. Hover and focus are handled by the same state, so they can't drift apart.
- Pressing a region (click, Enter or Space) keeps it active after the pointer or focus leaves (`aria-pressed`). Escape releases it.
- Regions become `role="button"` elements in the tab order only after hydration (`useSyncExternalStore` with a `false` server snapshot). Before that, and without JavaScript, they are labelled images in a group named by the caption, so nothing offers interaction that can't happen.
- Each button's accessible description is its list entry (`aria-describedby`).
- Dimming changes only opacity. The default (`0.7`) keeps the sample labels at 5.3:1 contrast. Dimmed regions are still content, so the prop's documentation gives the contrast rule.
- With reduced motion, highlighting is instant instead of a 0.25 s fade.

## Consequences

- Playwright tabs through every region on the pre-rendered page and checks that focus and hover mark the same entry, and runs axe while a region is highlighted. Without JavaScript, it checks the accessibility tree: a captioned group of labelled images and the full details list.
- The details list takes space under the diagram. A site that wants a compact layout can style it, for example as a side column. It shouldn't hide entries that aren't active.
