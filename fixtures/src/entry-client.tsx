import './styles.css';

import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';

import { App } from './App';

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
