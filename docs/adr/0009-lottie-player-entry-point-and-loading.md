# 0009: LottiePlayer has its own entry point and loads the player on demand

- **Status:** accepted
- **Date:** 2026-12-10

## Context

`LottiePlayer` renders Lottie animations through LottieFiles' dotLottie player (`@lottiefiles/dotlottie-react`). The player is far larger than the rest of this library:

- its script is 21.66 kB (minified and brotli-compressed, measured with `size-limit`), more than four times the size of every other component together;
- it renders with a WebAssembly module, `dotlottie-player.wasm`, which is 1.2 MB, fetched from a public CDN by default.

Most pages that use the other components don't show a Lottie animation, and a page that does usually shows it below the fold. The animation is also not driven by GSAP, so `gsap.matchMedia()` and ScrollTrigger would add nothing but weight.

## Decision

- `LottiePlayer` is exported from `accessible-motion/lottie`, not from the main entry. The dotLottie player is an optional peer dependency, so a site that never imports `accessible-motion/lottie` doesn't install it, and its bundler never has to resolve it.
- The player's script loads with a dynamic `import()`, only once a `LottiePlayer` frame comes within one viewport height of the screen. Its WebAssembly module loads after that, when the first animation is created. Until then the page ships only the component itself (1.49 kB).
- `setWasmUrl()` from `accessible-motion/lottie` points the player at a self-hosted copy of the WebAssembly module, so a site doesn't depend on a third-party CDN. It can be called before the player has loaded. The tests, the stories and the fixture page all use it.
- Reduced motion is read with `window.matchMedia()` through `useSyncExternalStore`, which updates live like the other components' `gsap.matchMedia()` branches, without importing GSAP. With reduced motion the animation doesn't play on its own and shows `staticFrame`; the button still plays it on request.
- Playback is decided in one place from three inputs: what the user chose with the button, whether autoplay applies (`autoplay` and reduced motion), and whether the frame is on screen. A choice made with the button sticks; scrolling only pauses and resumes.
- The frame has a fixed aspect ratio, and the canvas, poster and button are positioned inside it, so loading the player shifts no layout. `poster`, shown until the animation loads and without JavaScript, is decorative; `alt` is the text alternative, on an element with `role="img"`.

## Consequences

- Two `size-limit` checks cover it: the component alone, and the player's script that loads on demand. The WebAssembly module isn't JavaScript and isn't counted there.
- On the fixture page, Playwright checks that no `.wasm` file is requested before the animation is scrolled near, and that the one that is requested comes from the page's own origin.
- Because the player loads after hydration, the first frame appears a moment after the frame scrolls into view. A `poster` covers that gap.
