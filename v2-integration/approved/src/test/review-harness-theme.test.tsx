import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, waitFor } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, useApp } from '@/v2/runtime';
import { emulateColorScheme, reviewThemeFromSearch } from '@/review/theme';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
  // Deja el stub global de setup.ts como estaba.
  Object.defineProperty(window, 'matchMedia', { writable: true, value: (query: string) => ({ matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => {} }) });
});

describe('G9 · tema del harness de revisión', () => {
  it('la_url_decide_el_tema_y_solo_dark_cuenta', () => {
    expect(reviewThemeFromSearch('?embed=1&path=/esencias&theme=dark')).toBe('dark');
    expect(reviewThemeFromSearch('?embed=1&theme=light')).toBe('light');
    expect(reviewThemeFromSearch('?embed=1')).toBe('light');
    expect(reviewThemeFromSearch('?theme=DARK')).toBe('light');
  });

  it('emular_dark_solo_afecta_a_la_consulta_de_color_scheme', () => {
    emulateColorScheme('dark');
    expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(true);
    expect(window.matchMedia('(prefers-color-scheme: light)').matches).toBe(false);
    expect(window.matchMedia('(min-width: 768px)').media).toBe('(min-width: 768px)');
    emulateColorScheme('light');
    expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(false);
  });

  it('el_provider_real_pinta_dark_cuando_el_sistema_lo_pide', async () => {
    // Lo que hacía fallar las capturas: el entry forzaba la clase antes del montaje y
    // este efecto la revertía a `light`.
    function Probe() {
      return <span>{useApp().theme}</span>;
    }
    emulateColorScheme('dark');
    await renderSettled(<AppProvider><Probe /></AppProvider>);
    await waitFor(() => expect(document.documentElement.classList.contains('dark')).toBe(true));
  });
});
