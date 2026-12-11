// The Lottie player lives in its own entry point, `accessible-motion/lottie`,
// so the main entry never imports the optional dotLottie peer dependency.
export {
  LottiePlayer,
  type LottiePlayerProps,
  type LottieStaticFrame,
  setWasmUrl,
} from './LottiePlayer/LottiePlayer';
