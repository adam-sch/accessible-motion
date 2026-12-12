# Accessibility notes

These notes cover what each component does about reduced motion, pages without JavaScript, and the WCAG 2.2 success criteria that motion touches. A component can't make a page conform on its own. Your content, colors, headings and the rest of the page still need to meet the criteria. What these components promise is that they don't break them, and that they handle the motion-specific ones for you.

## Reduced motion

Each component chooses between a full-motion branch and a reduced-motion branch when it mounts. It switches branches when the operating system setting changes, without a reload. With `prefers-reduced-motion: reduce`, it does something defined, not just "no animation":

| Component            | With reduced motion                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `Reveal`             | Content is shown in place. No movement, no fade, no ScrollTrigger.                       |
| `Stagger`            | Every child is shown in place.                                                           |
| `CountUp`            | The final value is shown, with no counting.                                              |
| `SplitHeadline`      | The heading is never split.                                                              |
| `LogoMarquee`        | A static list of logos that wraps onto more rows. No copies and no pause button.         |
| `DrawPath`           | The SVG is shown fully drawn.                                                            |
| `ParallaxMedia`      | A still, centered crop.                                                                  |
| `PinnedSteps`        | Each step's media sits under its text. No sticky panel and no crossfades.                |
| `InteractiveDiagram` | Highlighting is instant, with no fade.                                                   |
| `LottiePlayer`       | A still frame (`staticFrame`). The animation plays only when its play button is pressed. |

`LottiePlayer` reads the setting with `window.matchMedia()`, because GSAP doesn't drive it. Every other component uses `gsap.matchMedia()`. [ADR 0003](./adr/0003-reduced-motion-branches.md) has the reasoning.

## Without JavaScript

The server renders the final state of every animation. Starting states (hidden, offset, split, undrawn) are applied on the client after hydration, so content stays readable if a script fails to load or is turned off.

| Component                                        | Without JavaScript                                                                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `Reveal`, `Stagger`, `SplitHeadline`, `DrawPath` | Shown in their final state.                                                                                               |
| `CountUp`                                        | Shows the final value.                                                                                                    |
| `LogoMarquee`                                    | A static, wrapping list. The layout is picked in CSS with `@media (scripting: enabled)`, so it never shifts on hydration. |
| `ParallaxMedia`                                  | A still, centered crop in a frame of fixed size.                                                                          |
| `PinnedSteps`                                    | Each step's heading, text and media in reading order.                                                                     |
| `InteractiveDiagram`                             | A captioned group of labelled images, with every region's details in the list under it.                                   |
| `LottiePlayer`                                   | The `poster`, if there is one, in a frame of fixed size, with the text alternative.                                       |

Controls that need script (the `LogoMarquee` and `LottiePlayer` buttons, and the diagram's regions as buttons) render only after hydration, so the page never offers an interaction it can't handle.

## WCAG success criteria

### 2.2.2 Pause, Stop, Hide (Level A)

This criterion applies to motion that starts on its own, lasts more than five seconds, and runs alongside other content.

- **`LogoMarquee`** moves until stopped. It has a visible pause button, and the button's choice sticks. It also pauses while the pointer is over it, while anything inside it has focus, and while it is off screen.
- **`LottiePlayer`** loops by default. It has a visible play and pause button, and the button's choice sticks. It also pauses while it is off screen. If you set `controls={false}`, the animation has no pause control: do that only with `loop={false}` for an animation of five seconds or less, or with controls of your own.
- **`Reveal`, `Stagger`, `SplitHeadline`, `CountUp` and `DrawPath`** (when not scrubbed) run once and finish in well under five seconds.
- **`ParallaxMedia`, `PinnedSteps` and scrubbed `DrawPath`** move only while the page is scrolled, by the amount it is scrolled. Nothing moves on its own.

### 2.3.1 Three Flashes or Below Threshold (Level A)

No component flashes. They animate `transform`, `opacity` and, in `DrawPath`, stroke dashes, with eased tweens that last a fraction of a second or longer. `PinnedSteps` crossfades its media once each time the current step changes (0.4 seconds by default). `InteractiveDiagram` dims regions in response to the pointer or keyboard, over 0.25 seconds.

### 2.3.3 Animation from Interactions (Level AAA)

Scroll-driven and hover-driven motion is interaction-triggered motion. Every component turns it off under `prefers-reduced-motion: reduce`, as listed above.

### 1.1.1 Non-text Content (Level A)

- **`DrawPath`** is `aria-hidden` (and not focusable) when it is decorative. With `title`, and optionally `description`, it is an image with that name and description.
- **`LottiePlayer`** puts its required `alt` on an element with `role="img"`. `alt=""` hides a decorative animation.
- **`InteractiveDiagram`** regions are labelled, and the diagram's caption names the group.
- **`LogoMarquee`** leaves each logo's text alternative to you, and hides its moving copies from assistive technology.

### 1.3.1 Info and Relationships, and 1.3.2 Meaningful Sequence (Level A)

- **`SplitHeadline`** keeps one heading with its full text in the accessibility tree while it is split, through a visually hidden copy ([ADR 0005](./adr/0005-split-text-screen-reader-copy.md)), and restores the original markup once it has animated.
- **`CountUp`** exposes only the final value. The changing digits are `aria-hidden`.
- **`Stagger`** renders the element you choose, such as a `ul`, so list semantics stay.
- **`LogoMarquee`** is one list with one entry per logo. Its copies are `aria-hidden` and `inert`.
- **`PinnedSteps`** reads each step's heading, text and media in order. The sticky panel is a layout choice, not a reordering ([ADR 0007](./adr/0007-pinned-steps-with-css-sticky.md)).

### 2.1.1 Keyboard, and 2.4.3 Focus Order (Level A)

- **`InteractiveDiagram`** regions are in the tab order, in the order you give them. Focus does exactly what hover does. Enter or Space keeps a region highlighted, and Escape releases it ([ADR 0008](./adr/0008-diagram-details-always-visible.md)).
- **`LogoMarquee`**: links inside it are focusable. Focus pauses the strip and brings the focused logo into view.
- **`PinnedSteps`**: focusing anything inside a step makes it the current step.
- **`LogoMarquee` and `LottiePlayer` buttons** are native `<button>` elements.

### 2.4.7 Focus Visible (Level AA) and 2.4.11 Focus Not Obscured (Minimum) (Level AA)

- Components never remove the site's focus outline. `InteractiveDiagram` adds a thicker stroke to the focused region's shapes (`--am-diagram-focus`).
- Focus never lands on something invisible:
  - `Reveal` and `Stagger` finish their animation the moment focus moves inside;
  - `PinnedSteps` shows the focused step's media;
  - `LogoMarquee` scrolls the focused logo into view.

### 4.1.2 Name, Role, Value (Level A)

- The `LogoMarquee` and `LottiePlayer` buttons change their accessible name with their state: "Pause logos" and "Play logos", "Pause animation" and "Play animation". You can set your own labels.
- `InteractiveDiagram` regions are `role="button"` with `aria-pressed`, and each is described by its entry in the details list.

### 1.4.3 Contrast (Minimum) (Level AA)

`InteractiveDiagram` dims inactive regions with opacity. Dimmed regions are still content, so their text needs 4.5:1 contrast while dimmed. The default `dim` of `0.7` keeps the sample labels at 5.3:1. Check your own colors if you lower it.

### 1.4.10 Reflow (Level AA) and 2.5.8 Target Size (Minimum) (Level AA)

- `PinnedSteps` switches to one column below `48rem`.
- `LogoMarquee` without motion wraps onto more rows.
- The `LogoMarquee` and `LottiePlayer` buttons are 2.5rem (40 px at the default font size) square, above the 24 px minimum.

### 1.4.13 Content on Hover or Focus (Level AA)

`InteractiveDiagram` shows details in a list that is always visible, not in a tooltip. Nothing appears, disappears or moves on hover ([ADR 0008](./adr/0008-diagram-details-always-visible.md)).

## How this is tested

- **axe** runs on every Storybook story (the a11y addon fails the test on any violation). Playwright runs axe on the hydrated fixture page, on the fixture page with its script blocked, and on the Next.js demo page.
- **Reduced motion:** Playwright checks every story, the fixture page and the demo page with `reducedMotion: 'reduce'`. Nothing may be left transparent or transformed, before or after scrolling. Unit tests switch the setting mid-animation through the Chrome DevTools Protocol.
- **Without JavaScript:** Playwright loads the fixture page and the demo page with JavaScript disabled, and with their scripts blocked, and checks that all text is visible and opaque.
- **No flash and no layout shift:** on the fixture page, Playwright samples every painted frame from the first byte. It fails if anything painted on screen is later hidden, or if the layout-shift score is above 0.
- **Accessibility tree:**
  - `CountUp` exposes only final values, even mid-count;
  - `SplitHeadline` is one heading with its full text while split;
  - `LogoMarquee` exposes one list;
  - without JavaScript, `InteractiveDiagram` is a captioned group of labelled images.
- **Keyboard:** interaction tests and Playwright tab through every diagram region, and press the marquee's and the Lottie player's buttons.

Automated checks don't replace testing with a screen reader and a keyboard on your own pages, with your own content.
