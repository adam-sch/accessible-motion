import './styles.css';

import wasmUrl from '@lottiefiles/dotlottie-web/dotlottie-player.wasm?url';
import { setWasmUrl } from 'accessible-motion/lottie';
import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';

import { App } from './App';

// Serve the Lottie renderer from this site rather than a public CDN.
setWasmUrl(wasmUrl);

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');

hydrateRoot(
  root,
  <StrictMode>
    <App />
  </StrictMode>,
  {
    onRecoverableError(error) {
      // Surface hydration mismatches to the end-to-end tests.
      console.error('Recoverable React error:', error);
    },
  },
);
