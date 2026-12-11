import type { ReactNode } from 'react';
import { cdp } from 'vitest/browser';

/** Emulates the OS reduce-motion setting through the Chrome DevTools Protocol. */
export async function emulateReducedMotion(reduce: boolean): Promise<void> {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }],
  });
}

/** Places its children well below the fold, with room to scroll past them. */
export function BelowTheFold({ children }: { children: ReactNode }) {
  return (
    <>
      <div style={{ height: '150vh' }} />
      {children}
      <div style={{ height: '150vh' }} />
    </>
  );
}

/** Polling options for waiting on a scroll-triggered animation to finish. */
export const UNTIL_ANIMATED = { timeout: 3000, interval: 50 };
