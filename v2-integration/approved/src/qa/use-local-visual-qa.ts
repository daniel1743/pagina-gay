import { useSyncExternalStore } from 'react';
import { localVisualQa } from './session';

/**
 * React binding for the local visual QA flag.
 * `available` decides whether the mode may be offered at all (DEV + explicit
 * flag); `active` is the per-tab state the owner turned on. Never authorization.
 */
export function useLocalVisualQa(): { available: boolean; active: boolean } {
  const active = useSyncExternalStore(localVisualQa.subscribe, localVisualQa.snapshot, () => false);
  return { available: localVisualQa.available(), active };
}
