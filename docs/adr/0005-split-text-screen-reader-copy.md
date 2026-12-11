# 0005: Split headings keep a visually hidden copy of their text

- **Status:** accepted
- **Date:** 2026-12-10

## Context

`SplitHeadline` wraps each word or line of a heading in its own element so it can animate the pieces in turn. Left as is, some screen readers read each piece as a separate item, or pause between them.

GSAP's SplitText has built-in handling for this. With `aria: 'auto'`, its default, it sets `aria-label` on the split element to the full text and puts `aria-hidden` on every piece. That depends on the label being read: support for `aria-label` on headings varies between screen readers in browse mode, and `aria-label` is not allowed on generic elements such as a `span` at all, which axe reports.

Splitting also replaces the text nodes React rendered, so React's own references to them go stale.

## Decision

- The heading is split only on the client, only under full motion, and only when it starts below the fold. Its server-rendered markup is plain text.
- SplitText runs with `aria: 'hidden'`, which hides the split text and every piece. The component then adds a visually hidden copy of the full text to the heading, so the heading's content, and its accessible name, is ordinary text.
- The original markup is restored, and the copy removed, as soon as the animation ends. It is also restored on unmount, on prop changes, and when reduced motion is turned on.
- `children` is a string. Links or buttons inside a split heading would be hidden from screen readers while still focusable.
- The text sits in a span keyed by the text, so when the text changes React replaces the span instead of editing a stale text node.

## Consequences

- Screen readers get the same heading, with the same name, before, during and after the animation. Unit tests check the accessible name while split; Playwright checks the accessibility tree and runs axe on the split heading on the pre-rendered page.
- The heading is in its split state only between hydration and the end of its animation, so find-in-page, text selection and translation tools see the original markup the rest of the time.
- Headings that need inline markup, such as emphasis, can't use `SplitHeadline`. `Reveal` animates them as a whole.
