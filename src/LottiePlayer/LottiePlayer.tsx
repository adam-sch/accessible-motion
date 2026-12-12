'use client';

import type { DotLottie } from '@lottiefiles/dotlottie-react';
import {
  type HTMLAttributes,
  lazy,
  type ReactElement,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { PlayPauseIcon } from '../internal/play-pause-icon';
import { useHydrated } from '../internal/use-hydrated';
import { visuallyHidden } from '../internal/visually-hidden';

/** Which frame to show while the animation is not playing on its own. */
export type LottieStaticFrame = 'first' | 'last' | number;

export interface LottiePlayerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** URL of a `.lottie` or Lottie JSON file. Give this or `data`. */
  src?: string;
  /**
   * Lottie JSON, as an object or a string. Give this or `src`. Keep the value
   * stable (a module constant, or memoized): a new value loads it again.
   */
  data?: string | Record<string, unknown>;
  /**
   * Text alternative: what the animation shows or means. Pass `''` for an
   * animation that is purely decorative, to hide it from assistive
   * technology.
   */
  alt: string;
  /** The frame's aspect ratio, as a CSS value. Defaults to `'1 / 1'`. */
  aspectRatio?: string;
  /** Play it as soon as it is on screen. Defaults to `true`. */
  autoplay?: boolean;
  /** Start again from the beginning when it ends. Defaults to `true`. */
  loop?: boolean;
  /** Playback speed. Defaults to `1`. */
  speed?: number;
  /**
   * The frame shown while it isn't playing on its own: with reduced motion,
   * or with `autoplay` off. A frame number, `'first'` or `'last'`. Defaults
   * to `'last'`, which is usually the animation's finished state.
   */
  staticFrame?: LottieStaticFrame;
  /**
   * Shown until the animation has loaded, and in its place without
   * JavaScript: a still image of it, for example. Decorative; `alt` is the
   * text alternative.
   */
  poster?: ReactNode;
  /**
   * Show the play and pause button. Defaults to `true`. Without it, a looping
   * animation that plays on its own has no way to be paused (WCAG 2.2.2), so
   * turn it off only with `loop={false}` for an animation of five seconds or
   * less, or with your own controls.
   */
  controls?: boolean;
  /** Accessible name of the button while it plays. Defaults to `'Pause animation'`. */
  pauseLabel?: string;
  /** Accessible name of the button while it is paused. Defaults to `'Play animation'`. */
  playLabel?: string;
  /** Class for the button, to restyle it. */
  buttonClassName?: string;
}

/**
 * Layout for the frame: the animation and poster fill it, and the button
 * sits in its corner, so nothing shifts as it loads. `:where()` keeps
 * specificity at zero, so a site's own styles win.
 */
const STYLES = `
:where([data-am-lottie]) { position: relative; }
:where([data-am-lottie-media], [data-am-lottie-poster]) { position: absolute; inset: 0; }
:where([data-am-lottie-poster]) > * {
  display: block; width: 100%; height: 100%; object-fit: contain;
}
:where([data-am-lottie-button]) {
  position: absolute; inset-inline-end: 0.5rem; inset-block-end: 0.5rem;
  display: grid; place-items: center; width: 2.5rem; height: 2.5rem; padding: 0;
  border: 1px solid currentColor; border-radius: 50%; background: Canvas; color: CanvasText;
  cursor: pointer;
}
`;

let wasmUrl: string | undefined;
let applyWasmUrl: ((url: string) => void) | undefined;

/**
 * Serves the dotLottie WebAssembly renderer from your own URL instead of the
 * player's default CDN. Call it once, before any animation loads.
 */
export function setWasmUrl(url: string): void {
  wasmUrl = url;
  applyWasmUrl?.(url);
}

/**
 * The dotLottie player (its script, then its WebAssembly renderer) loads only
 * when the first animation comes near the viewport, so pages pay nothing for
 * it up front.
 */
const DotLottieReact = lazy(async () => {
  const player = await import('@lottiefiles/dotlottie-react');
  applyWasmUrl = player.setWasmUrl;
  if (wasmUrl) player.setWasmUrl(wasmUrl);
  return { default: player.DotLottieReact };
});

/** How far ahead of the viewport the player starts loading. */
const PRELOAD_MARGIN = '100% 0px';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

/** The OS reduce-motion setting; `false` on the server. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

const PLAYBACK_EVENTS = ['load', 'play', 'pause', 'stop', 'complete', 'destroy'] as const;

/** Whether the player has loaded and whether it is playing, kept in sync with its events. */
function usePlayerState(player: DotLottie | null): { loaded: boolean; playing: boolean } {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!player) return () => undefined;
      for (const type of PLAYBACK_EVENTS) player.addEventListener(type, onChange);
      return () => {
        for (const type of PLAYBACK_EVENTS) player.removeEventListener(type, onChange);
      };
    },
    [player],
  );
  // One snapshot string, so the store compares by value.
  const state = useSyncExternalStore(
    subscribe,
    () => `${String(player?.isLoaded ?? false)},${String(player?.isPlaying ?? false)}`,
    () => 'false,false',
  );
  const [loaded, playing] = state.split(',');
  return { loaded: loaded === 'true', playing: playing === 'true' };
}

function frameNumber(frame: LottieStaticFrame, totalFrames: number): number {
  const last = Math.max(0, totalFrames - 1);
  if (frame === 'first') return 0;
  if (frame === 'last') return last;
  return Math.min(last, Math.max(0, frame));
}

/**
 * A Lottie animation (through the dotLottie player) that plays only while it
 * is on screen.
 *
 * - It plays while it is visible and pauses when it scrolls off screen.
 * - A visible button pauses and plays it (WCAG 2.2.2, Pause, Stop, Hide).
 *   Once paused with the button, it stays paused.
 * - With `prefers-reduced-motion: reduce`, it doesn't play on its own and
 *   shows `staticFrame`; the button still plays it on request.
 * - `alt` is its text alternative, on an element with `role="img"`.
 * - Without JavaScript, the frame keeps its size and shows `poster`.
 * - The dotLottie player loads only once the frame is about a screen away.
 */
export function LottiePlayer({
  src,
  data,
  alt,
  aspectRatio = '1 / 1',
  autoplay = true,
  loop = true,
  speed = 1,
  staticFrame = 'last',
  poster,
  controls = true,
  pauseLabel = 'Pause animation',
  playLabel = 'Play animation',
  buttonClassName,
  style,
  ...rest
}: LottiePlayerProps): ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<DotLottie | null>(null);
  const [visible, setVisible] = useState(false);
  const [near, setNear] = useState(false);
  // 'auto' follows `autoplay` and reduced motion; the button sets 'play' or 'pause'.
  const [choice, setChoice] = useState<'auto' | 'play' | 'pause'>('auto');
  const reducedMotion = useReducedMotion();
  const hydrated = useHydrated();
  const { loaded, playing } = usePlayerState(player);

  const wantsToPlay = choice === 'auto' ? autoplay && !reducedMotion : choice === 'play';

  // Track whether the frame is on screen, and load the player once it is
  // close.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onScreen = new IntersectionObserver((entries) => {
      for (const entry of entries) setVisible(entry.isIntersecting);
    });
    const nearby = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    onScreen.observe(root);
    nearby.observe(root);
    return () => {
      onScreen.disconnect();
      nearby.disconnect();
    };
  }, []);

  // A non-looping animation that has finished counts as paused, so the
  // button offers to play it again.
  useEffect(() => {
    if (!player) return;
    const onComplete = () => {
      setChoice('pause');
    };
    player.addEventListener('complete', onComplete);
    return () => {
      player.removeEventListener('complete', onComplete);
    };
  }, [player]);

  // Play while wanted and on screen; otherwise pause. Until someone uses the
  // button, a paused animation shows its static frame.
  useEffect(() => {
    if (!player || !loaded) return;
    if (wantsToPlay && visible) {
      player.play();
      return;
    }
    if (player.isPlaying) player.pause();
    if (choice === 'auto') player.setFrame(frameNumber(staticFrame, player.totalFrames));
  }, [player, loaded, wantsToPlay, visible, choice, staticFrame]);

  const togglePlaying = () => {
    setChoice(wantsToPlay ? 'pause' : 'play');
  };

  const decorative = alt === '';

  return (
    <div
      ref={rootRef}
      data-am-lottie=""
      data-playing={playing ? '' : undefined}
      style={{ aspectRatio, ...style }}
      {...rest}
    >
      <style href="accessible-motion-lottie-player" precedence="default">
        {STYLES}
      </style>
      <div
        data-am-lottie-media=""
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': alt })}
      >
        {poster !== undefined && (
          <div data-am-lottie-poster="" hidden={loaded}>
            {poster}
          </div>
        )}
        {near && (
          <Suspense>
            <DotLottieReact
              src={src}
              data={data}
              loop={loop}
              speed={speed}
              autoplay={false}
              renderConfig={{ autoResize: true, freezeOnOffscreen: false }}
              dotLottieRefCallback={setPlayer}
            />
          </Suspense>
        )}
      </div>
      {controls && hydrated && (
        <button
          type="button"
          className={buttonClassName}
          data-am-lottie-button=""
          onClick={togglePlaying}
        >
          <PlayPauseIcon playing={wantsToPlay} />
          <span style={visuallyHidden}>{wantsToPlay ? pauseLabel : playLabel}</span>
        </button>
      )}
    </div>
  );
}
