# accessible-motion

[![CI](https://github.com/adam-sch/accessible-motion/actions/workflows/ci.yml/badge.svg)](https://github.com/adam-sch/accessible-motion/actions/workflows/ci.yml)

**[Storybook](https://adam-sch.github.io/accessible-motion/)** · **[Demo page](https://adam-sch.github.io/accessible-motion/demo/)** · **[Accessibility notes](./docs/accessibility.md)**

React components for the scroll animations marketing sites ask for, built on [GSAP](https://gsap.com), ScrollTrigger, SplitText and DrawSVG, plus a Lottie player built on LottieFiles' dotLottie player. Every component renders readable HTML on the server, has a defined reduced-motion behavior, and cleans up after itself.

## Components

| Component            | What it does                                                                           | With `prefers-reduced-motion: reduce`                              |
| -------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `Reveal`             | Fades and slides content in when it scrolls into view.                                 | Content is shown in place. No movement, no fade, no ScrollTrigger. |
| `Stagger`            | Animates its direct children in, one after another.                                    | Every child is shown in place.                                     |
| `CountUp`            | Counts a statistic up to its value when it scrolls into view.                          | The final value is shown, with no counting.                        |
| `SplitHeadline`      | Animates a heading in, word by word or line by line.                                   | The heading is never split.                                        |
| `LogoMarquee`        | A continuously scrolling strip of logos, with a pause button.                          | A static list of logos that wraps onto more rows.                  |
| `DrawPath`           | Draws an SVG's strokes when it scrolls into view, once or tied to the scroll position. | The SVG is shown fully drawn.                                      |
| `ParallaxMedia`      | An image or video that drifts slightly as the page scrolls past it.                    | A still, centered crop.                                            |
| `PinnedSteps`        | Steps of text that scroll past a sticky panel showing the current step's media.        | Each step's media sits under its text.                             |
| `InteractiveDiagram` | An SVG diagram whose regions highlight their details on hover, focus or press.         | Highlighting is instant.                                           |
| `LottiePlayer`       | Plays a Lottie animation while it is on screen, with a play and pause button.          | A still frame. It plays only when the play button is pressed.      |

## Previews

Recorded from the [demo page](#demo-page) with `pnpm gifs`. Each one plays three times and stops on its final state. With reduced motion turned on, your browser shows a still image of that final state instead.

<table>
<tr>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/split-headline-and-stagger.png">
  <img src="docs/media/split-headline-and-stagger.gif" alt="A heading animates in word by word, then six feature cards fade up one after another.">
</picture>
<br><strong>SplitHeadline and Stagger</strong>
</td>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/logo-marquee.png">
  <img src="docs/media/logo-marquee.gif" alt="A row of placeholder company wordmarks scrolls slowly to the left, with a round pause button at its right end.">
</picture>
<br><strong>LogoMarquee</strong>
</td>
</tr>
<tr>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/parallax-media.png">
  <img src="docs/media/parallax-media.gif" alt="As the page scrolls, an illustration of hills under an orange sun drifts slightly within its fixed frame.">
</picture>
<br><strong>ParallaxMedia</strong>
</td>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/pinned-steps.png">
  <img src="docs/media/pinned-steps.gif" alt="Three onboarding steps scroll past on the left while a panel on the right stays in place and crossfades to each step's screen.">
</picture>
<br><strong>PinnedSteps</strong>
</td>
</tr>
<tr>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/count-up-and-draw-path.png">
  <img src="docs/media/count-up-and-draw-path.gif" alt="Three statistics count up to their values, and a line chart draws itself from left to right.">
</picture>
<br><strong>CountUp and DrawPath</strong>
</td>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/interactive-diagram.png">
  <img src="docs/media/interactive-diagram.gif" alt="The pointer moves across four boxes in a diagram; each one highlights in turn, with its entry in the details list below.">
</picture>
<br><strong>InteractiveDiagram</strong>
</td>
</tr>
<tr>
<td width="50%">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/lottie-player.png">
  <img src="docs/media/lottie-player.gif" alt="A green status light pulses, with a play and pause button in the corner of its frame.">
</picture>
<br><strong>LottiePlayer</strong>
</td>
</tr>
</table>

All of them share the same rules:

- **Readable without JavaScript.** The server renders the final state. Starting styles are applied on the client, inside `useGSAP()`, so nothing stays hidden if a script fails to load.
- **No flash on hydration.** Content that is already on screen when a component mounts is left as it is. Only content below the fold animates.
- **Motion can be paused.** `LogoMarquee` and `LottiePlayer`, the components that keep moving, pause off screen and have a visible pause button (WCAG 2.2.2). `LogoMarquee` also pauses on hover and on focus, and its copies are `aria-hidden` and `inert` ([ADR 0006](./docs/adr/0006-logo-marquee-layout-and-pausing.md)).
- **No layout shift.** Only `transform` and `opacity` animate, plus stroke dashes in `DrawPath`, which repaint a stroke without moving anything. `CountUp` reserves the width of its widest text, and `LogoMarquee` picks its one-row layout in CSS before the page hydrates.
- **Keyboard-safe.** If focus moves into content that hasn't animated in yet, the animation finishes immediately.
- **Screen readers get the real text.** `CountUp`'s changing digits are `aria-hidden`; a visually hidden copy of the final text is read instead. `SplitHeadline` does the same with its split words or lines, and restores the original markup once it has animated ([ADR 0005](./docs/adr/0005-split-text-screen-reader-copy.md)).
- **Live reduced-motion switching.** `gsap.matchMedia()` (or, in `LottiePlayer`, `window.matchMedia()`) swaps between the full-motion and reduced-motion branches when the OS setting changes, without a reload.
- **Cleaned up on unmount.** Tweens, ScrollTriggers and media-query listeners are reverted by `useGSAP()`.

The [accessibility notes](./docs/accessibility.md) list what each component does with reduced motion and without JavaScript, and the WCAG 2.2 criteria it handles.

## Usage

> The package isn't published to npm yet. To try it, browse the [Storybook](https://adam-sch.github.io/accessible-motion/), or clone the repo and run it locally (see [Running locally](#running-locally)).

Peer dependencies: `react` 19, `gsap` 3.13 or later, and `@gsap/react` 2.1.2 or later. GSAP and all of its plugins are free, including for commercial use, under GSAP's own [standard license](https://gsap.com/community/standard-license/).

```tsx
import { CountUp, Reveal, SplitHeadline, Stagger } from 'accessible-motion';

export function Features() {
  return (
    <section aria-labelledby="features-title">
      <SplitHeadline id="features-title">Everything a platform team asks for</SplitHeadline>

      <Stagger as="ul" className="feature-grid">
        <li>Deploy previews</li>
        <li>Role-based access</li>
        <li>Audit log</li>
      </Stagger>

      <dl>
        <dt>Teams onboarded</dt>
        <dd>
          <CountUp value={1200} suffix="+" />
        </dd>
      </dl>
    </section>
  );
}
```

The components are client components (`'use client'`) with serializable props, so they can be rendered directly from a Next.js Server Component.

### Shared props

`Reveal` and `Stagger` render the element you choose with `as` and pass other HTML attributes through.

| Prop               | Default                             | Description                                                                                                 |
| ------------------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `direction`        | `'up'`                              | Direction content moves as it appears: `'up'`, `'down'`, `'left'`, `'right'` or `'none'` (fade only).       |
| `distance`         | `24`                                | Distance travelled, in pixels.                                                                              |
| `duration`         | `0.6` (`Reveal`), `0.5` (`Stagger`) | Seconds.                                                                                                    |
| `delay`            | `0`                                 | Seconds.                                                                                                    |
| `stagger`          | `0.08`                              | `Stagger` only: seconds between one child and the next.                                                     |
| `threshold`        | `0.85`                              | How far down the viewport the element's top edge must reach before it animates, from 0 (top) to 1 (bottom). |
| `initiallyVisible` | `'show'`                            | `'show'` leaves on-screen content alone at mount. Use `'animate'` for client-only views.                    |

`SplitHeadline` takes its text as a string and renders the heading level you choose with `as` (default `'h2'`). It also takes `by` (`'words'`, the default, or `'lines'`), `mask` (slide each piece up from behind a clipping edge instead of fading it in), `duration` (default `0.6`), `stagger` (default `0.06` for words and `0.12` for lines), `delay`, `threshold` and `initiallyVisible`.

`LogoMarquee` takes the logos as children (each becomes a list item) and a `label` for the list. It also takes `speed` (pixels per second, default `40`), `direction` (`'left'`, the default, or `'right'`), `gap` (a CSS length, default `'3rem'`), `pauseLabel` and `playLabel` (the button's accessible names, default `'Pause logos'` and `'Play logos'`) and `buttonClassName`.

`DrawPath` renders an `<svg>` around the shapes you pass and takes any SVG attribute. Without a `title` it is decorative (`aria-hidden`, not focusable); with `title`, and optionally `description`, it is an image with that name and description. It also takes `selector` (the shapes to draw, default every path, line, polyline, polygon, rect, circle and ellipse), `duration` (default `1.5`), `delay`, `stagger`, `scrub` (draw with the scroll position instead of once), `threshold` and `initiallyVisible`.

`ParallaxMedia` wraps one image, picture or video, which it stretches to cover its frame. Give the frame a size with `aspectRatio` (such as `'16 / 9'`) or your own styles. `strength` (default `0.12`) is how far the media drifts, as a fraction of the frame's height; the media is that much taller than the frame, so no edge ever shows. The motion is tied to the scroll position, so nothing moves while the page is still.

`PinnedSteps` takes `steps`, an array of `{ title, content, media }`, plus `headingLevel` (default `'h3'`) and `fade` (crossfade seconds, default `0.4`). The page scrolls natively; the panel is CSS `position: sticky`. The two-column layout applies from `48rem` wide; below that, and with reduced motion or without JavaScript, each step's media sits under its text. Set `--am-step-height` and `--am-steps-top` to change how tall each step is and where the panel sticks ([ADR 0007](./docs/adr/0007-pinned-steps-with-css-sticky.md)).

`InteractiveDiagram` takes a `title` (its caption and accessible name), a `viewBox`, and `regions`, an array of `{ id, label, detail, shape }` in the order keyboard users should visit them. Decorative SVG, such as connecting lines, goes in `children`. `dim` (default `0.7`) is the opacity of the other regions while one is active; keep any text in them at 4.5:1 contrast. The details are always listed under the diagram, and the active entry gets `data-active` for styling ([ADR 0008](./docs/adr/0008-diagram-details-always-visible.md)).

`CountUp` also takes `value`, `from` (default `0`), `decimals` (defaults to the decimals in `value`), `prefix`, `suffix`, `formatOptions` (passed to `Intl.NumberFormat`) and `locale` (default `'en-US'`, so the server and the browser format the number the same way).

### LottiePlayer

`LottiePlayer` is exported from `accessible-motion/lottie`, so the main entry never depends on the dotLottie player. Install `@lottiefiles/dotlottie-react` (0.22 or later) to use it.

```tsx
import { LottiePlayer, setWasmUrl } from 'accessible-motion/lottie';

// Optional: serve the player's WebAssembly renderer yourself instead of from its default CDN.
// Copy node_modules/@lottiefiles/dotlottie-web/dist/dotlottie-player.wasm into your public folder.
setWasmUrl('/dotlottie-player.wasm');

export function DeployStatus() {
  return (
    <LottiePlayer
      src="/animations/deploy.lottie"
      alt="A rocket lifting off as the deploy starts"
      poster={<img src="/animations/deploy.png" alt="" />}
    />
  );
}
```

It takes `src` (a `.lottie` or Lottie JSON URL) or `data` (Lottie JSON; keep it stable, because a new value loads it again), and `alt`, the text alternative on an element with `role="img"` (`''` hides a decorative animation). It also takes `aspectRatio` (default `'1 / 1'`), `autoplay` (default `true`), `loop` (default `true`), `speed`, `staticFrame` (the frame shown with reduced motion or before it plays: a number, `'first'` or `'last'`, the default), `poster` (shown until it loads and without JavaScript), `controls` (default `true`; turn it off only for a non-looping animation of five seconds or less, or with your own controls, so it can always be paused), `pauseLabel`, `playLabel` and `buttonClassName`. It plays only while it is on screen, and once paused with the button it stays paused. The player's script (21.66 kB) loads only when the animation is about one screen away ([ADR 0009](./docs/adr/0009-lottie-player-entry-point-and-loading.md)).

## Demo page

[`demo/`](./demo) is a small Next.js site: a landing page for Acme Cloud, a fictional company, that uses every component. It is a static export (`output: 'export'`) built against this package's build output, the way a site would install it. The page itself is a Server Component, and each animation component hydrates on its own. It serves the Lottie renderer from its own origin with `setWasmUrl()`.

```sh
pnpm demo         # builds the library, then runs the demo on http://localhost:3100
pnpm build:demo   # static export in demo/out
pnpm demo:budget  # checks the page's JavaScript budget
pnpm gifs         # records the previews above from the built demo page (run pnpm build:demo first)
```

The budget covers every script file the built page loads before any interaction, brotli-compressed: 201.57 kB against a budget of 215 kB, almost all of it React, Next.js and GSAP. The Lottie player's 21.66 kB chunk loads later, once its animation is near the viewport, so it isn't counted. Playwright checks the built page too: axe after hydration, no console errors, nothing left mid-animation after scrolling through, every element final under reduced motion, readable text without JavaScript, and no `.wasm` request until the animation is near.

## Architecture

```mermaid
flowchart TD
  subgraph Server
    R[React render] --> H[HTML in its final state, with no animation styles]
  end
  subgraph Browser
    H --> P[First paint: content is readable]
    P --> U["Hydration: useGSAP() runs"]
    U --> M{"gsap.matchMedia()"}
    M -- reduce --> F[Keep the final state]
    M -- no-preference --> V{On screen or scrolled past?}
    V -- yes --> F
    V -- no --> S[Set start state: opacity 0 and an offset]
    S --> T[ScrollTrigger enters, or focus moves inside]
    T --> A[Animate transform and opacity, then clear inline styles]
  end
  U -. unmount .-> X[Context reverted: tweens, ScrollTriggers, media queries]
```

Key decisions are recorded in [`docs/adr`](./docs/adr):

- [0001: Build with tsdown, as unbundled ESM](./docs/adr/0001-build-with-tsdown.md)
- [0002: Server-rendered HTML is the final state](./docs/adr/0002-server-rendered-final-state.md)
- [0003: An explicit reduced-motion branch for every component](./docs/adr/0003-reduced-motion-branches.md)
- [0004: Test animation behavior in a real browser](./docs/adr/0004-test-in-a-real-browser.md)
- [0005: Split headings keep a visually hidden copy of their text](./docs/adr/0005-split-text-screen-reader-copy.md)
- [0006: LogoMarquee picks its layout in CSS and pauses on every interaction](./docs/adr/0006-logo-marquee-layout-and-pausing.md)
- [0007: PinnedSteps uses CSS sticky positioning, not ScrollTrigger pinning](./docs/adr/0007-pinned-steps-with-css-sticky.md)
- [0008: InteractiveDiagram keeps its details in a visible list](./docs/adr/0008-diagram-details-always-visible.md)
- [0009: LottiePlayer has its own entry point and loads the player on demand](./docs/adr/0009-lottie-player-entry-point-and-loading.md)

```
src/
  Reveal/, Stagger/, CountUp/,   component, stories and tests for each
  SplitHeadline/, LogoMarquee/,
  DrawPath/, ParallaxMedia/,
  PinnedSteps/, InteractiveDiagram/,
  LottiePlayer/
  lottie.ts                      the accessible-motion/lottie entry point
  internal/motion.ts             matchMedia conditions, ScrollTrigger setup, viewport helpers
  internal/use-scroll-reveal.ts  shared hook behind Reveal and Stagger
  internal/visually-hidden.ts    screen-reader-only style
fixtures/                        pre-rendered sample page for end-to-end tests
demo/                            Next.js demo page (static export)
e2e/                             Playwright tests
docs/adr/                        architecture decision records
```

## Running locally

Requires Node 22.19 or later and pnpm 10. There are no environment variables.

```sh
pnpm install
pnpm storybook        # Storybook on http://localhost:6006
pnpm check            # typecheck, lint, format check, unit + Storybook tests, build, size budgets
```

To see the reduced-motion behavior, turn on your OS setting or use Chrome DevTools (Rendering → Emulate CSS media feature `prefers-reduced-motion`). The stories update without a reload.

End-to-end tests run in Playwright against the built Storybook, a small server-rendered fixture page and the demo page:

```sh
pnpm exec playwright install chromium   # first run only
pnpm build-storybook
pnpm build:fixture
pnpm build:demo
pnpm e2e
```

## Hosting

[`.github/workflows/pages.yml`](./.github/workflows/pages.yml) publishes Storybook at the root of the repository's GitHub Pages site, and the demo page at `/demo/`, after every push to `main`: [Storybook](https://adam-sch.github.io/accessible-motion/) and the [demo page](https://adam-sch.github.io/accessible-motion/demo/). It is skipped while the repository is private.

## Tests and CI

GitHub Actions runs on every pull request and on pushes to `main`:

- **Typecheck, lint, build and size:** `tsc` (strict), ESLint (typescript-eslint strict type-checked, react-hooks, jsx-a11y, Storybook), Prettier, the tsdown build with publint, `size-limit`, and the demo page build with its JavaScript budget.
- **Unit and Storybook tests:** Vitest in Chromium (browser mode). Unit tests cover server markup, scroll behavior, reduced motion (emulated through the Chrome DevTools Protocol, including switching it on mid-animation), keyboard focus, layout stability and cleanup on unmount, all under React Strict Mode. Every story runs as a test: its play function plus an axe scan that fails on any violation.
- **End-to-end tests:** Playwright against the built Storybook, the pre-rendered fixture page and the built demo page:
  - every story, with `reducedMotion: 'reduce'` and with full motion, ends with nothing transparent or transformed;
  - with JavaScript disabled, and when the app script fails to load, all content is readable;
  - after hydration, nothing that was painted on screen is hidden again, and the layout-shift score is 0;
  - mid-count, the accessibility tree only contains `CountUp`'s final values;
  - `LogoMarquee` moves, stops with its pause button and on hover, stays still under reduced motion, shows every logo unclipped without JavaScript, and exposes only one list;
  - `ParallaxMedia` drifts with the scroll position without uncovering its frame, is still under reduced motion, and covers its frame without JavaScript;
  - `PinnedSteps` reads heading, text and media for each step in order, shows the current step's media, scrolls natively, and lays each step out inline with reduced motion or without JavaScript;
  - every `InteractiveDiagram` region is reachable with Tab, focus and hover mark the same details, axe passes while one is highlighted, and without JavaScript it is a captioned group of labelled images with its details listed;
  - `LottiePlayer` loads its WebAssembly renderer only near the viewport and from the page's own origin, plays on screen, pauses off screen and with its button, stays still under reduced motion until played, and shows its poster and text alternative without JavaScript;
  - `DrawPath`'s chart is an image with a name and description, draws in on scroll, and is fully drawn with reduced motion or without JavaScript;
  - while split, `SplitHeadline` is one heading with its full text in the accessibility tree, and passes axe;
  - axe passes on the hydrated page and on the page without its script.

### Bundle size

Budgets are set per component in [`.size-limit.js`](./.size-limit.js) and checked in CI. Sizes are minified and brotli-compressed, measured with `size-limit` on this repo's build. React, `gsap` and `@gsap/react` are peer dependencies, so they aren't counted except in the last row. The dotLottie player's WebAssembly renderer (`dotlottie-player.wasm`, 1.2 MB) isn't JavaScript and isn't counted.

| Import                                                               | Size     | Budget  |
| -------------------------------------------------------------------- | -------- | ------- |
| `Reveal`                                                             | 776 B    | 900 B   |
| `Stagger`                                                            | 785 B    | 900 B   |
| `CountUp`                                                            | 1.09 kB  | 1.25 kB |
| `DrawPath`                                                           | 864 B    | 1 kB    |
| `InteractiveDiagram`                                                 | 982 B    | 1.1 kB  |
| `SplitHeadline`                                                      | 819 B    | 1 kB    |
| `LogoMarquee`                                                        | 1.66 kB  | 1.9 kB  |
| `ParallaxMedia`                                                      | 666 B    | 800 B   |
| `PinnedSteps`                                                        | 1.05 kB  | 1.25 kB |
| All components                                                       | 4.97 kB  | 5.7 kB  |
| `LottiePlayer` (from `accessible-motion/lottie`)                     | 1.49 kB  | 1.7 kB  |
| The dotLottie player script, loaded on demand                        | 21.66 kB | 24 kB   |
| All components, with GSAP core, ScrollTrigger, SplitText and DrawSVG | 48.95 kB | 52 kB   |

## Status

All five planned phases are done:

- [#1](https://github.com/adam-sch/accessible-motion/issues/1): library scaffold, Storybook, CI, and `Reveal`, `Stagger` and `CountUp`
- [#2](https://github.com/adam-sch/accessible-motion/issues/2): `SplitHeadline`, `LogoMarquee` and `DrawPath`
- [#3](https://github.com/adam-sch/accessible-motion/issues/3): `PinnedSteps`, `ParallaxMedia` and `InteractiveDiagram`
- [#4](https://github.com/adam-sch/accessible-motion/issues/4): `LottiePlayer` and the demo page
- [#5](https://github.com/adam-sch/accessible-motion/issues/5): the GitHub Pages workflow, README previews and accessibility notes

The package isn't published to npm.

## License

[MIT](./LICENSE). GSAP is distributed under its own [standard license](https://gsap.com/community/standard-license/).

All names and figures in the stories and the fixture page are sample content for Acme Cloud, a fictional company.
