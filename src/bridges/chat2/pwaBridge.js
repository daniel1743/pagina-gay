import { demand } from '../../contracts/chat2/result.js';

/** Native prompt/state stay owned by the existing host. No event listeners or storage. */
export function createPwaBridge(readPwa) {
  if (typeof readPwa !== 'function') return null;
  const snapshot = () => {
    const source = readPwa();
    demand(source && typeof source.isInstalled === 'boolean', 'INVALID_RESPONSE');
    // This is the existing deferredPrompt object, never an event reconstructed from props.
    demand(source.deferredPrompt === null || (typeof source.deferredPrompt === 'object' && source.deferredPrompt !== null), 'INVALID_RESPONSE');
    return source;
  };
  return Object.freeze({
    getPromptEvent() { return snapshot().deferredPrompt; },
    isInstalled() { return snapshot().isInstalled; },
  });
}
