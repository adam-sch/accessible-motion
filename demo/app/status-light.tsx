'use client';

import { LottiePlayer, setWasmUrl } from 'accessible-motion/lottie';

import { asset } from './asset';

// Serve the Lottie renderer from this site (scripts/copy-assets.ts puts it in
// public/) rather than from a public CDN.
setWasmUrl(asset('/dotlottie-player.wasm'));

export function StatusLight() {
  return (
    <LottiePlayer
      className="status-light"
      src={asset('/animations/status-light.json')}
      alt="A green status light pulsing while a deploy runs"
      poster={<img src={asset('/animations/status-light.svg')} alt="" />}
      pauseLabel="Pause status animation"
      playLabel="Play status animation"
    />
  );
}
