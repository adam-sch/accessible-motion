import type { ReactNode } from 'react';
import { expect, waitFor } from 'storybook/test';

/**
 * Starts its children below the fold, under a prompt to scroll, so
 * scroll-triggered stories behave as they would further down a page.
 */
export function ScrollStage({ children }: { children: ReactNode }) {
  return (
    <div className="scroll-stage">
      <p className="scroll-prompt">Scroll down to see the animation.</p>
      <div className="scroll-spacer" />
      {children}
      <div className="scroll-spacer scroll-spacer--end" />
    </div>
  );
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Waits until an element is in its final state: fully opaque and not transformed. */
export async function expectSettled(element: Element): Promise<void> {
  await waitFor(
    async () => {
      const style = getComputedStyle(element);
      await expect(style.opacity).toBe('1');
      await expect(style.transform).toBe('none');
    },
    { timeout: 3000 },
  );
}

/** Docs-page settings for stories that need their own scrollable frame. */
export const scrollingDocs = {
  docs: { story: { inline: false, height: '420px' } },
};
