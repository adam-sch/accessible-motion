import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

/**
 * `false` on the server and during hydration, `true` once the component has
 * hydrated. Controls that need script render only once there is script to
 * handle them.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
