# 0006: LogoMarquee picks its layout in CSS and pauses on every interaction

- **Status:** accepted
- **Date:** 2026-12-10

## Context

A logo marquee moves continuously. Two of the rules in ADR 0002 and 0003 need a different shape here:

- **Final state.** A marquee has no final position. Without JavaScript, and with reduced motion, the readable state is every logo, visible and still. A moving strip is one clipped row instead. Switching from a wrapped list to one row on hydration would shift the page if the strip is on screen.
- **Moving content.** WCAG 2.2.2 (Pause, Stop, Hide) requires a way to pause any motion that starts automatically, lasts more than five seconds and runs alongside other content.

A seamless loop also needs copies of the logos, which screen readers and keyboard users shouldn't meet twice.

## Decision

- The component ships a small stylesheet through React 19's `<style href precedence>`, which is hoisted and deduplicated, on the server too. It chooses the layout with `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`:
  - without JavaScript, or with reduced motion, the logos wrap onto as many rows as they need;
  - otherwise they sit on one clipped row from the first paint, so starting the animation moves nothing.
- The copies are rendered on the client only, after the strip is measured, as many as it takes to fill the strip. Each copy list is `aria-hidden` and `inert`.
- Only the track's `transform` animates. The tween is paused:
  - while the pointer is over the logos;
  - while focus is on a logo, after moving the strip so that logo is fully visible;
  - while the strip is off screen (`IntersectionObserver`);
  - after the user presses the pause button, until they press it again. Hovering and leaving doesn't override that choice.
- The pause button is rendered only while the strip can move. It is positioned over the strip's edge, so adding it shifts no layout. Its accessible name changes between "Pause logos" and "Play logos" and can be translated through props.
- With reduced motion there is no tween, no copies and no button. Turning reduced motion on while the strip moves removes all three.

## Consequences

- A visitor with JavaScript disabled, or reduced motion on, sees every logo. Playwright checks that no logo is clipped in both cases, and that the strip doesn't move under reduced motion.
- If JavaScript is enabled but the app script fails to load, the media query still picks the one-row layout, so logos past the strip's width are clipped. They stay in the accessibility tree.
- The pause button sits over the last logo in view. Sites can restyle it with `buttonClassName`; the built-in styles use `:where()` so any site rule wins.
- The end-to-end "final state" checks skip the marquee track, since it has no final state; its own tests check that it moves, pauses and stops.
