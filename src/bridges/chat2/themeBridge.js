import { demand } from '../../contracts/chat2/result.js';

/** Receives a live getter of the existing ThemeContext value; never writes it. */
export function createThemeBridge(readTheme) {
  if (typeof readTheme !== 'function') return null;
  return Object.freeze({
    getSnapshot() {
      const source = readTheme();
      demand(source && ['light', 'dark'].includes(source.theme), 'INVALID_RESPONSE');
      return { theme: source.theme };
    },
  });
}
